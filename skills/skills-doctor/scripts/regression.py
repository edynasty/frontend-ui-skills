#!/usr/bin/env python3
"""Behaviour checks for the installed, trusted local tools. Never point at user data."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

SKILLS = Path(__file__).resolve().parents[2]
UI = SKILLS / 'ui-design'
GO = SKILLS / 'go-best-practices/scripts/go-clean-plan.sh'
DOCTOR = Path(__file__).with_name('doctor.py')


def _find_chrome():
    candidates = [
        os.environ.get('CHROME_PATH'),
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/Applications/Chromium.app/Contents/MacOS/Chromium',
        '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
        '/usr/bin/google-chrome',
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
        shutil.which('chromium'),
        shutil.which('chromium-browser'),
        shutil.which('google-chrome'),
    ]
    return next((p for p in candidates if p and os.access(p, os.X_OK)), None)


class Sandbox(unittest.TestCase):
    def setUp(self):
        box = tempfile.TemporaryDirectory(prefix='skills-regression-')
        self.addCleanup(box.cleanup)
        self.dir = Path(box.name).resolve()

    def invoke(self, *cmd, status=0, env=None, cwd=None):
        p = subprocess.run(cmd, cwd=cwd or self.dir, text=True, capture_output=True, timeout=35, env=env)
        self.assertEqual(p.returncode, status, (cmd[:3], p.stdout[-1000:], p.stderr[-1000:]))
        return p.stdout

    def ui(self, tool, *args, **options):
        return self.invoke('node', UI / 'scripts' / (tool + '.mjs'), *args, **options)


class LocalProtection(Sandbox):
    def test_generation_preflights_all_assets(self):
        for starter, asset in [('admin','ui/kit.js'), ('glass','img/dunes.jpg'), ('phone','ui/wallpaper.jpg')]:
            folder = self.dir / starter
            existing = folder / asset
            existing.parent.mkdir(parents=True)
            existing.write_text('keep')
            options = ['--look=液态玻璃'] if starter == 'phone' else []
            self.ui('start', folder/'new.html', '--from='+starter, *options, status=2)
            self.assertEqual([x for x in folder.rglob('*') if x.is_file()], [existing])
            self.assertEqual(existing.read_text(), 'keep')
        (self.dir/'ui').symlink_to(self.dir/'admin/ui', target_is_directory=True)
        self.ui('start', 'link.html', '--from=blank', '--force', status=2)
        self.assertEqual((self.dir/'admin/ui/kit.js').read_text(), 'keep')
        self.ui('start', 'other/a.html', '--from=phone', '--look=毛玻璃', '--wallpaper=missing', status=2)
        self.assertFalse((self.dir/'other/ui').exists())
        self.ui('start', 'other/a.html', '--from=phone', '--look=液态玻璃', '--offline')
        self.assertTrue((self.dir/'other/ui/wallpaper.jpg').is_file())
        self.assertTrue((self.dir/'other/ui/glass.css').is_file())
        self.ui('start', 'admin/new.html', '--from=admin', '--force')
        self.assertTrue((self.dir/'admin/new.html').is_file())
        self.assertNotEqual((self.dir/'admin/ui/kit.js').read_text(), 'keep')

    def test_no_implicit_remote_fonts(self):
        self.ui('start','sample.html','--from=web/06')
        html = self.dir/'sample.html'
        before = html.read_text()
        self.assertNotIn('fonts.googleapis.', before)
        # No network capability is available even on a regression.
        (self.dir/'deny.cjs').write_text("global.fetch=()=>{process.exit(87)}")
        env = dict(os.environ, NODE_OPTIONS='--require=./deny.cjs')
        self.ui('font',html,'Public Font','500','示例字符',env=env,status=2)
        self.ui('font',html,'Public Font','500','示例字符','--offline','--allow-network',env=env,status=2)
        self.assertEqual(html.read_text(), before)
        for _ in range(2):
            self.ui('font',html,'Figtree','500',f'--local={UI}/vendor/figtree.woff2',env=env)
        self.assertEqual(html.read_text().count('data:font/woff2;base64,'),1)
        self.ui('font',html,'Figtree','500','--local=sample.html',env=env,status=2)

    def test_worktrees_are_opt_in(self):
        env = {k:v for k,v in os.environ.items() if not k.startswith(('GIT_', 'GO'))}
        env.update(HOME=str(self.dir), TMPDIR=str(self.dir), GIT_CONFIG_NOSYSTEM='1', GOTOOLCHAIN='local', GOENV='off')
        repo = self.dir/'primary'
        self.invoke('git','init','-q','-b','main',repo,env=env)
        # Disposable one-file history, no checkout/objects/config from any existing repository.
        subprocess.run(['git','-C',repo,'fast-import','--quiet'], env=env,check=True,
                       input=b'commit refs/heads/main\ncommitter Fixture <checks@example.invalid> 1 +0000\ndata 4\nseed\nM 100644 inline .gitignore\ndata 8\nprivate\n\ndone\n')
        for name in ('in use','kept','locked','ignored','free'):
            self.invoke('git','-C',repo,'worktree','add','-q','-b',name.replace(' ', '-'),self.dir/name,'main',env=env)
        (self.dir/'ignored/private').write_text('local')
        self.invoke('git','-C',repo,'worktree','lock',self.dir/'locked',env=env)
        args=['bash',GO,'--repo',repo,'--base','main']
        def cleanup(*extra,status=1,cwd=None):
            return self.invoke(*args,'--apply-worktrees',*extra,env=env,status=status,cwd=cwd)
        cleanup(status=2)
        cleanup('--worktree',repo)
        cleanup('--worktree',self.dir/'ignored')
        cleanup('--worktree',self.dir/'locked')
        cleanup('--worktree',self.dir/'kept','--protect',self.dir/'kept')
        cleanup('--worktree',self.dir/'kept',cwd=self.dir/'kept')
        with (self.dir/'in use/.gitignore').open() as opened:
            cleanup('--worktree',opened.name.rsplit('/',1)[0])
        self.invoke(*args,env=env)
        self.assertTrue((self.dir/'free/.gitignore').exists())
        cleanup('--worktree',self.dir/'free',status=0)
        self.assertFalse((self.dir/'free').exists())
        for name in ('in use','kept','locked','ignored'):
            self.assertTrue((self.dir/name/'.gitignore').exists())

    def test_inventory_and_conflict(self):
        root = self.dir/'skills'
        local = root/'art'
        up,base = self.dir/'upstream',self.dir/'base'
        for path in (base,local,up):
            path.mkdir(parents=True)
            (path/'SKILL.md').write_text('---\nname: art\ndescription: compose\n---\n[ref](style.md)')
            (path/'style.md').write_text(path.name)
        cmd = [sys.executable, DOCTOR,'--root',root,'--json']
        self.assertEqual(json.loads(self.invoke(*cmd,'--compare','art',up,'--base',base)),{'style.md':'conflict'})
        (local/'style.md').unlink()
        result = json.loads(self.invoke(*cmd,status=1))
        self.assertIn('style.md',result['errors'][0])
        self.assertFalse((local/'style.md').exists())


class Browser(Sandbox):
    @classmethod
    def setUpClass(cls):
        try:
            from playwright.sync_api import sync_playwright
        except ImportError as exc:
            raise unittest.SkipTest(f'playwright not installed: {exc}')
        chrome = _find_chrome()
        if not chrome:
            raise unittest.SkipTest('Chrome/Chromium binary not found (set CHROME_PATH)')
        cls.driver = sync_playwright().start()
        cls.addClassCleanup(cls.driver.stop)
        cls.browser = cls.driver.chromium.launch(executable_path=chrome, headless=True)
        cls.addClassCleanup(cls.browser.close)

    def open(self, path, width=1200):
        page = self.browser.new_page(viewport={'width':width,'height':800},reduced_motion='reduce',has_touch=width<600)
        self.addCleanup(page.close)
        page.set_default_timeout(2600)
        page.goto(path)
        return page

    def test_phone_tabs(self):
        self.ui('start','home.html','--from=phone','--look=苹果')
        src = (self.dir/'home.html').read_text()
        for n in (2,3,4,5):
            file = self.dir/f'phone-{n}.html'
            tabs = ''.join(f'<a href="#p{i}">项目{i}</a>' for i in range(n-2))
            file.write_text(src.replace('<div data-bar>','<div data-bar>'+tabs))
            page = self.open(file.as_uri(),320)
            for width in (320,375,430):
                page.set_viewport_size({'width':width,'height':800})
                rects = page.locator('.tabbar a, #add').evaluate_all('(nodes) => nodes.map(el=>el.getBoundingClientRect().toJSON())')
                self.assertEqual(len(rects),n+1)
                self.assertTrue(all(min(r['width'],r['height'])>=43.9 and 0<=r['left']<r['right']<=width for r in rects),rects)
                self.assertTrue(all(a['right'] <= b['left']+.1 for a,b in zip(rects,rects[1:])),rects)
            page.click('#add')
            page.keyboard.press('3')
            page.locator('#kinds button').first.focus()
            page.keyboard.press('Space')
            page.locator('#tray').wait_for(state='hidden')
            self.assertIn('¥3',page.locator('#days button').first.inner_text())
            page.close()

    def test_admin_selection_and_empty(self):
        self.ui('start','admin.html','--from=admin')
        page=self.open((self.dir/'admin.html').as_uri()+'#orders')
        chosen=page.locator('#orders [data-bulk]')
        page.locator('[data-pick]').first.check()
        self.assertTrue(chosen.is_visible())
        page.locator('#orders [data-filter]').select_option(label='门店')
        self.assertTrue(chosen.is_hidden())
        page.locator('[data-pick]').first.check()
        page.fill('#orders [data-search]','no-hit')
        self.assertTrue(chosen.is_hidden())
        self.assertIn('清除条件',page.locator('#orders [data-grid]').inner_text())
        page.click('[data-clear]')
        self.assertTrue(page.locator('[data-pick]').first.is_visible())

    def test_actions_and_focus(self):
        self.ui('start','blank.html','--from=blank')
        file=self.dir/'fixture.html'
        file.write_text('''<!doctype html><html lang="zh-CN"><script defer src="ui/lucide.js"></script><script defer src="ui/basecoat.js"></script><script defer src="ui/kit.js"></script>
<button id="launch">编辑</button><output id="times">0</output><section id="table"><div data-grid></div></section>
<section id="q"><ul data-list></ul><div data-item></div></section><ol id="toaster" class="toaster"></ol>
<script>addEventListener('DOMContentLoaded',()=>{
 // Hold the response until the test releases Shift, independent of machine speed.
 const act=()=>{document.querySelector('#times').textContent++;return new Promise(resolve=>addEventListener('keyup',()=>resolve(),{once:true}))};
 document.querySelector('#launch').onclick=()=>openSheet({title:'编辑',body:'<input value="保留">',actions:[{label:'失败',run:async()=>{await act();throw Error('server');}},{label:'保存',run:act}]});
 dataTable('#table',{rows:[],columns:[{key:'id',label:'id'}]});
 queue('#q',{rows:[{id:1},{id:2}],open:r=>!r.done,line:r=>({title:r.id}),detail:r=>'内容'+r.id,actions:[{label:'处理',run:async r=>{await act();r.done=true;return {text:'已处理'}}}]});
});</script></html>''')
        page=self.open(file.as_uri())
        self.assertNotIn('清除条件', page.locator('#table').inner_text())
        self.assertIn('暂无',page.locator('#table').inner_text())
        page.click('#launch')
        page.get_by_role('button',name='失败').dblclick()
        self.assertTrue(page.locator('dialog').is_visible())
        page.keyboard.press('Shift')
        page.locator('dialog [role=alert]').wait_for()
        self.assertEqual(page.locator('dialog input').input_value(),'保留')
        self.assertEqual(page.locator('#times').inner_text(),'1')
        page.get_by_role('button',name='保存').dblclick()
        self.assertTrue(page.locator('dialog').is_visible())
        page.keyboard.press('Shift')
        page.locator('dialog').wait_for(state='hidden')
        self.assertEqual(page.locator('#times').inner_text(),'2')
        self.assertTrue(page.locator('#launch:focus').count())
        page.get_by_role('button',name='处理').dblclick()
        page.keyboard.press('Shift')
        page.locator('[data-row="2"][aria-current]').wait_for()
        self.assertEqual(page.locator('#times').inner_text(),'3')
        self.assertEqual(page.locator('[data-row]').count(),1)

    def test_coverage_and_missed_click(self):
        file=self.dir/'long.html'
        file.write_text('''<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}div{overflow:auto;height:120px}p{margin:0;height:120px}</style>
<h1>任务</h1><button disabled>删除</button><p>当前清单</p><div>列表<p>首行</p><p>末行</p></div><div>资料<p>摘要</p><p>详情</p></div><section style="height:8750px">更多</section><p style="color:#fafafa">末屏提示</p>''')
        output = json.loads(self.ui('look',file,'--widths=1200','--full','--json','--out=shots',status=1))
        r=output['reports'][0]
        self.assertGreater(len(r['files']),9)
        self.assertGreaterEqual(len(r['coverage']),3)
        self.assertTrue(any('末屏提示' in f for f in r['fix']),r['fix'])
        self.assertTrue(all(c['complete'] for c in r['coverage']),r['coverage'])
        output=json.loads(self.ui('look',file,'--widths=1200','--click=#absent','--json','--out=missing',status=1))
        self.assertTrue(any('absent' in x for x in output['reports'][0]['unknown']))
        output=json.loads(self.ui('look',file,'--widths=1200','--full','--max-frames=2','--json','--out=limited',status=1))
        self.assertTrue(output['reports'][0]['unknown'])

    def test_brand_and_target_size(self):
        file=self.dir/'brand.html'
        file.write_text('''<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>button{height:44px;width:50px;background:#2563eb;color:white;border:0} @media(max-width:600px){button{width:32px}}</style><h1>工具</h1><p>说明</p><button>存</button>''')
        out=json.loads(self.ui('look',file,'--widths=1200,375','--json','--out=hits',status=1))
        desktop, mobile = out['reports']
        self.assertEqual(desktop['fix'],[])
        self.assertTrue(any('默认色' in msg for msg in desktop['check']))
        self.assertTrue(any('点击区域' in msg for msg in mobile['fix']))
if __name__ == '__main__':
    unittest.main(verbosity=2)
