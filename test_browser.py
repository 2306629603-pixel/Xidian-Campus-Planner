"""Isolated Edge regression against the built static page, no external services."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
 browser=pw.chromium.launch(channel='msedge',headless=True)
 for width,height,touch in [(1366,768,False),(390,844,True)]:
  context=browser.new_context(viewport=dict(width=width,height=height),has_touch=touch,is_mobile=touch)
  page=context.new_page()
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_default_timeout(4000)
  page.goto(Path(__file__).with_name('index.html').resolve().as_uri())
  loc=page.locator
  expect(loc('header')).to_contain_text('V2.4.1')
  expect(loc('#result')).to_contain_text('4330')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  def press(selector):
   button=loc(selector)
   button.tap() if touch else button.click()
  press('#pinMode')
  m=loc('#map')
  rect=m.bounding_box()
  x,y=rect['width']*.5,rect['y']+rect['height']*.55
  before=m.get_attribute('viewBox')
  page.mouse.move(x,y)
  page.mouse.down()
  page.mouse.move(x+60,y+25,steps=8)
  page.mouse.up()
  assert before!=m.get_attribute('viewBox')
  expect(loc('#pinDialog')).not_to_be_visible()
  if touch:page.touchscreen.tap(x,y)
  else:page.mouse.click(x,y)
  expect(loc('#pinDialog')).to_be_visible()
  loc('#pinName').fill('QA地点')
  press('#favorite')
  press('#pinForm button[value=start]')
  expect(loc('#start')).to_have_value('QA地点')
  page.reload()
  expect(loc('#saved')).to_contain_text('QA地点')
  press('#mine summary')
  press('#saved button:last-child')
  page.reload()
  expect(loc('#mine')).not_to_be_visible()
  press('button[onclick="conflictExample()"]')
  expect(loc('#result')).to_contain_text('7 分钟')
  assert not errors,errors
  print(width,height,'OK')
  context.close()
 browser.close()
