"""Navigation des panneaux dans les tests d'interaction."""


def open_command(page,pane):
    if not page.evaluate('(pane)=>document.body.classList.contains("command-open")&&document.querySelector(".command-panel").dataset.pane===pane',pane):
        page.locator('#'+{'army':'armyPanelButton','formation':'formationPanelButton','ai':'aiPanelButton'}[pane]).click()


def close_command(page):
    if page.evaluate('document.body.classList.contains("command-open")'):
        page.locator('#closeCommandPanel').click()


def sim_tab(page,name):
    if page.locator('[data-sim-tab="'+name+'"]').get_attribute('aria-selected')!='true':
        page.locator('[data-sim-tab="'+name+'"]').click()


def scene_tab(page,name):
    if page.locator('[data-scene-tab="'+name+'"]').get_attribute('aria-selected')!='true':
        page.locator('[data-scene-tab="'+name+'"]').click()
