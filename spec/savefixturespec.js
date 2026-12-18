'use strict'

// SYNTHESIZED fixture, not captured from a real browser session.
// Inline copy of spec/fixtures/save-v1.json (karma only serves files listed in karma.conf.js).
// Keep both in sync. See docs/save-fixture.md for how to replace it with a real capture.
describe('Testing LoadGame with save fixture v1', function() {

	const PLAYER_KEY = 'tribetronSave.player'
	const CAMPAIGN_KEY = 'tribetronSave.campaign'

	const FIXTURE = {
		'tribetronSave.player': '{"name":"Fixture","money":57,"team":{"robots":[{"stunned":0,"type":{"levelRequirement":1,"price":10,"maxHealth":10,"meleeDamage":5,"intelligence":"low","typeName":"hunter","description":"Hunter seeks closest opponent to rumble with."},"typeName":"hunter","destroyed":false,"currentHealth":10,"damaged":0,"shield":0,"myTurn":false},{"stunned":0,"type":{"levelRequirement":2,"price":12,"heal":4,"maxHealth":8,"intelligence":"medium","typeName":"medic","description":"Medic tries to help the closest injured ally."},"typeName":"medic","destroyed":false,"currentHealth":3,"damaged":0,"shield":0,"myTurn":false},{"stunned":0,"type":{"levelRequirement":1,"price":1,"maxHealth":9,"meleeDamage":8,"intelligence":"insane","typeName":"totter","description":"Totter tots around randomly until hitting obstacle, damaging itself and the target greatly in the process. Will explode when destroyed damaging surrounding bots."},"typeName":"totter","destroyed":false,"currentHealth":5,"damaged":0,"shield":0,"myTurn":false}],"name":"Fixtures","botsByTypeAlive":[{"typeName":"hunter","bots":[]},{"typeName":"box","bots":[]},{"typeName":"medic","bots":[]},{"typeName":"totter","bots":[]},{"typeName":"radiator","bots":[]},{"typeName":"psycho","bots":[]},{"typeName":"crate","bots":[]},{"typeName":"zipper","bots":[]},{"typeName":"multiplicator","bots":[]},{"typeName":"cannoneer","bots":[]},{"typeName":"sniper","bots":[]},{"typeName":"hacker","bots":[]},{"typeName":"destructor","bots":[]},{"typeName":"trasher","bots":[]},{"typeName":"psycho-medic","bots":[]},{"typeName":"hottot","bots":[]},{"typeName":"megahunter","bots":[]},{"typeName":"titan","bots":[]},{"typeName":"tauron","bots":[]},{"typeName":"colossus","bots":[]},{"typeName":"atomitum","bots":[]},{"typeName":"plutan","bots":[]},{"typeName":"disablor","bots":[]},{"typeName":"doctor","bots":[]},{"typeName":"emanator","bots":[]},{"typeName":"trapper","bots":[]},{"typeName":"cannon","bots":[]},{"typeName":"bomb","bots":[]},{"typeName":"lazor","bots":[]},{"typeName":"nuka","bots":[]},{"typeName":"strongbox","bots":[]},{"typeName":"spike","bots":[]},{"typeName":"hackram","bots":[]},{"typeName":"kamikaze","bots":[]},{"typeName":"quicko","bots":[]}]},"level":4,"tactics":true,"avatar":{"stunned":0,"type":{"maxHealth":35,"meleeDamage":11,"intelligence":"smartypants","typeName":"avatar","description":"Avatar of the player"},"typeName":"avatar","destroyed":false,"currentHealth":35,"damaged":0,"shield":0,"myTurn":false}}',
		'tribetronSave.campaign': '{"scenarios":["HereItBegins","level0","pairs","level1","Totterhall","level2","conquest0","level3","Run","level4","pairs2","BehindWall","Watchout","Lab","level5","chess0","Bombs","level6","pairs3","Asylum","level7","Hackers","pairs4","level8","Farm","Combs","level9","conquest1","level9b","Explosion","level10","pairs5","level11","Hospital","level12","conquest2","BehindWall2","Combo","level13","chess1","level14","Final"],"currentScenario":"conquest0"}'
	}

	var loadGame, playerService, campaignService, $location
	var backup = {}

	beforeEach(function() {
		backup[PLAYER_KEY] = localStorage.getItem(PLAYER_KEY)
		backup[CAMPAIGN_KEY] = localStorage.getItem(CAMPAIGN_KEY)
		localStorage.setItem(PLAYER_KEY, FIXTURE[PLAYER_KEY])
		localStorage.setItem(CAMPAIGN_KEY, FIXTURE[CAMPAIGN_KEY])
	})

	afterEach(function() {
		localStorage.removeItem(PLAYER_KEY)
		localStorage.removeItem(CAMPAIGN_KEY)
		angular.forEach(backup, function(value, key) {
			if (value !== null) localStorage.setItem(key, value)
		})
	})

	beforeEach(module('Tribetron'))

	beforeEach(inject(function(LoadGame, Player, Campaign, _$location_) {
		loadGame = LoadGame
		playerService = Player
		campaignService = Campaign
		$location = _$location_
		playerService.reset()
		campaignService.reset()
	}))

	it('fixture strings are valid json', function() {
		expect(function() { JSON.parse(FIXTURE[PLAYER_KEY]) }).not.toThrow()
		expect(function() { JSON.parse(FIXTURE[CAMPAIGN_KEY]) }).not.toThrow()
	})

	it('detects the fixture as a save', function() {
		expect(loadGame.isThereNoSave()).toBe(false)
	})

	it('restores the player from the fixture', function() {
		loadGame.load()
		var player = playerService.getPlayer()
		expect(player.name).toEqual('Fixture')
		expect(player.money).toEqual(57)
		expect(player.level).toEqual(4)
		expect(player.tactics).toBe(true)
		expect(player.team.name).toEqual('Fixtures')
		expect(player.avatar.type.maxHealth).toEqual(35)
		expect(player.avatar.type.meleeDamage).toEqual(11)
	})

	it('restores the roster with current health from the fixture', function() {
		loadGame.load()
		var robots = playerService.getPlayer().team.robots
		expect(robots.map(function(bot) { return bot.type.typeName })).toEqual(['hunter', 'medic', 'totter'])
		expect(robots.map(function(bot) { return bot.currentHealth })).toEqual([10, 3, 5])
		angular.forEach(robots, function(bot) {
			expect(bot.team).toBe(playerService.getPlayer().team)
			expect(bot.destroyed).toBe(false)
		})
	})

	it('restores the campaign from the fixture', function() {
		loadGame.load()
		var campaign = campaignService.getCampaign()
		expect(campaign.scenarios.length).toEqual(42)
		expect(campaign.scenarios[0]).toEqual('HereItBegins')
		expect(campaign.currentScenario).toEqual('conquest0')
		expect(campaign.loaded).toBe(true)
		expect(campaign.isCompleted()).toBe(false)
	})

	it('navigates to /game with loaded=1', function() {
		loadGame.load()
		expect($location.path()).toEqual('/game')
		expect($location.search().loaded).toEqual('1')
	})
})
