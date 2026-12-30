/* Building definitions: one {factor, moneyCost, proofCost} per building,
 * grouped in tiers of 5. Costs are strings so values past 2^53 stay exact
 * (Building coerces them to Decimal via freshBuildings).
 * To add a tier, follow ADDING_A_TIER.md: this table plus the per-tier
 * arrays, numTiers, the tier-upgrade/prestige plumbing in script.js, and
 * the row/upgrade templates + CSS in index.html/derivative_clicker.css.
 */
var BUILDING_DEFS = [
	{factor:1.1, moneyCost:"0.1", proofCost:"0"}, {factor:1.1, moneyCost:"25000", proofCost:"0"}, {factor:1.3, moneyCost:"0", proofCost:"3"}, {factor:1.1, moneyCost:"5", proofCost:"0"}, {factor:1.05, moneyCost:"1000", proofCost:"0"},
	{factor:1.2, moneyCost:"500", proofCost:"0"}, {factor:1.3, moneyCost:"20000000", proofCost:"0"}, {factor:1.8, moneyCost:"0", proofCost:"20000"}, {factor:1.2, moneyCost:"1000", proofCost:"0"}, {factor:1.2, moneyCost:"100000000", proofCost:"0"},
	{factor:1.3, moneyCost:"20000", proofCost:"0"}, {factor:1.8, moneyCost:"1000000000", proofCost:"0"}, {factor:2.5, moneyCost:"0", proofCost:"1000000"}, {factor:1.4, moneyCost:"100000", proofCost:"0"}, {factor:1.5, moneyCost:"10000000000000", proofCost:"0"},
	{factor:1.5, moneyCost:"1000000", proofCost:"1000"}, {factor:2.5, moneyCost:"500000000000", proofCost:"0"}, {factor:4, moneyCost:"0", proofCost:"30000000"}, {factor:2, moneyCost:"10000000", proofCost:"0"}, {factor:2, moneyCost:"1000000000000000000", proofCost:"0"},
	{factor:2, moneyCost:"200000000", proofCost:"500000"}, {factor:3, moneyCost:"20000000000000", proofCost:"0"}, {factor:5, moneyCost:"0", proofCost:"1000000000"}, {factor:2.7, moneyCost:"10000000000", proofCost:"0"}, {factor:3, moneyCost:"100000000000000000000000", proofCost:"0"},
	{factor:2.3, moneyCost:"50000000000", proofCost:"25000000"}, {factor:3.5, moneyCost:"10000000000000000", proofCost:"0"}, {factor:6, moneyCost:"0", proofCost:"300000000000"}, {factor:3.2, moneyCost:"10000000000000", proofCost:"0"}, {factor:3.5, moneyCost:"10000000000000000000000000", proofCost:"0"},
	{factor:2.7, moneyCost:"1000000000000", proofCost:"1000000000"}, {factor:4, moneyCost:"500000000000000000", proofCost:"0"}, {factor:8, moneyCost:"0", proofCost:"10000000000000"}, {factor:3.7, moneyCost:"1000000000000000", proofCost:"0"}, {factor:4, moneyCost:"1000000000000000000000000000", proofCost:"0"},
	{factor:3.1, moneyCost:"50000000000000", proofCost:"50000000000"}, {factor:4.5, moneyCost:"30000000000000000000", proofCost:"0"}, {factor:9, moneyCost:"0", proofCost:"500000000000000"}, {factor:4.2, moneyCost:"10000000000000000000000000000000", proofCost:"0"}, {factor:4.5, moneyCost:"1000000000000000000000000000000", proofCost:"0"},
	{factor:3.4, moneyCost:"2000000000000000", proofCost:"2000000000000"}, {factor:5, moneyCost:"1000000000000000000000", proofCost:"0"}, {factor:10, moneyCost:"0", proofCost:"20000000000000000"}, {factor:4.6, moneyCost:"100000000000000000000000000000000000", proofCost:"0"}, {factor:5, moneyCost:"1000000000000000000000000000000000", proofCost:"0"},
	{factor:3.7, moneyCost:"1e41000", proofCost:"1e40961"}, {factor:5.5, moneyCost:"1e41003", proofCost:"0"}, {factor:11, moneyCost:"0", proofCost:"1e40964"}, {factor:5.1, moneyCost:"1e41020", proofCost:"0"}, {factor:5.5, moneyCost:"1e41018", proofCost:"0"}
];

var startPlayer = {
	//currencies
	money: new Decimal("0.1"),
	moneyPerSecond: new Decimal(0),
	netMoneyPerSecond: new Decimal(0),
	moneyPerClick: new Decimal(1),
	moneyPerAutoclick: new Decimal(0),
	clickPower: 1,
	proofs: new Decimal(0),
	proofsPerSecond: new Decimal(0),
	costPerProof: 5,
	deriv1Money: 0.05,
	
	/* main buildings: indexes
	0: deriv1, 1: combinatorics, 2: computer, 3: high schooler, 4: mathematician
	5: deriv2, 6: probability, 7: assembly line, 8: undergraduate, 9: andrew wiles
	10: deriv3, 11: number theory, 12: factory, 13: graduate student, 14: kurt godel
	15: deriv4, 16: calculus, 17: factory architect, 18: postdoc, 19: bernhard riemann 
	20: deriv5, 21: algebra, 22: design school, 23: research scientist, 24: carl gauss
	25: deriv6, 26: geometry, 27: dean of architecture, 28: lab manager, 29: leonhard euler
	30: deriv7, 31: arithmetic, 32: chancellor, 33: research lab, 34: isaac newton
	35: deriv8, 36: topology, 37: national academy, 38: research institute, 39: david hilbert
	40: deriv9, 41: analysis, 42: global consortium, 43: think tank, 44: emmy noether
	45: deriv10, 46: set theory, 47: world university, 48: innovation lab, 49: maryam mirzakhani
	*/
	buildings: freshBuildings(),

	/* upgrades: indexes
	tier upgrades: 0: tier 1 upgrade, 1: tier 2 upgrade, 2: tier 3 upgrade, 3: tier 4 upgrade, 4: tier 5 upgrade, 5: tier 6 upgrade, 6: tier 7 upgrade
	upgrades: 0: autoclicker, 1: click improver
	*/	
	tierUpgrades: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
	upgrades: [0, 0, 0],
	tierUpgradeCosts: [new Decimal(1000000), new Decimal(1000000000), new Decimal("1000000000000"), new Decimal("1000000000000000"), new Decimal("1000000000000000000"), new Decimal("1000000000000000000000"), new Decimal("1000000000000000000000000"), new Decimal("1e27"), new Decimal("1e30"), new Decimal("1e33")],
	upgradeCosts: [new Decimal(100000), new Decimal(10000000), new Decimal("1e12")],

	//upgrade multipliers
	mult: [new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1)],
	
	//other tracking variables
	clickTracker: 0,
	updateInterval: new Decimal(1000),
	numToBuy: 1,
	timeMult: new Decimal(1), //note that the period of updates is updateInterval*timeMult
	proofCurrPerTick: new Decimal(0),
	mathematicianCurrPerTick: new Decimal(0),
	
	//these variables aren't changed by resets	
	//statistics
	totalMoneyEarned: new Decimal(0),
	totalProofs: new Decimal(0),
	totalClicks: 0,
	totalManualClicks: 0,
	totalTicks: 0,
	proofsToNextCurr: new Decimal("10000000000000"),
	proofsToCurrTracker: new Decimal(0),
	mathematiciansToNextCurr: new Decimal(7000000000),
	mathematiciansToNextCurrTracker: new Decimal(0),
	resetCurrTracker: new Decimal(0), //this variable does have to be reset
	infiniCurr: 0,
	infiniResetDone: false,
	
	//reset currency buyable things: all reset curr stuff is erased by infini-resets
	resetCurrFactor: 5, //integer
	buildingInterval: 10,
	autoclickInterval: 60,
	clicksToGain: 25,
	
	/*reset currency buyables: columns down
	 * 0: tier 5,                  6: click improver stage 1,  12: building tick decrease stage 1, 18: autoclicker tick decrease stage 1
	 * 1: tier 6,                  7: click improver stage 2,  13: building tick decrease stage 2, 19: autoclicker tick decrease stage 2
	 * 2: tier 7,                  8: click improver stage 3,  14: building tick decrease stage 3, 20: autoclicker tick decrease stage 3
	 * 3: factor decrease stage 1, 9: click improver stage 4,  15: building tick decrease stage 4, 21: reset currency conversion factor stage 1
	 * 4: factor decrease stage 2, 10: click improver stage 5, 16: building tick decrease stage 5, 22: reset currency conversion factor stage 2
	 * 5: factor decrease stage 3, 11: click improver stage 6, 17: building tick decrease stage 6, 23: reset currency conversion factor stage 3
	 */
	currBuyables: [new CurrBuyable([10, 0, 0, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 50, 0, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 100, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 100, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 0, 100, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 0, 0, 100, 0, 0, 0]),
	               new CurrBuyable([1e3, 0, 0, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 1e3, 0, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 2e3, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 5e3, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 0, 1e4, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 0, 0, 2e4, 0, 0, 0]),
				   new CurrBuyable([1e5, 0, 0, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 1e5, 0, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 2e5, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 2e5, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 0, 5e5, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 0, 0, 5e5, 0, 0, 0]),
	               new CurrBuyable([1e7, 0, 0, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 1e7, 0, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 2e7, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 1e9, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 0, 2e9, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 0, 0, 5e9, 0, 0, 0]), new CurrBuyable([0, 0, 0, 0, 0, 0, 1e31, 0, 0]), new CurrBuyable([0, 0, 0, 0, 0, 0, 5e31, 0, 0]), new CurrBuyable([0, 0, 0, 0, 0, 0, 2e32, 0, 0]), new CurrBuyable([0, 0, 0, 0, 0, 0, 5e32, 0, 0])],
	
	achievements: [new Achievement("First Click", "Click for the first time!", "player.totalManualClicks > 0"), new Achievement("Clicking 'Expert'", "Click 100 times", "player.totalManualClicks > 100"),
				   new Achievement("Needs More Click", "Click 1000 times", "player.totalManualClicks > 1000"), new Achievement("Algorithmic Clicker", "Click 10000 times", "player.totalManualClicks > 10000"),
				   new Achievement("Clickmeister", "Click 100000 times", "player.totalManualClicks > 100000"), new Achievement("Clickmaster", "Click 1 million times", "player.totalManualClicks > 1e6"),
				   new Achievement("You're Probably Autoclicking", "Click 10 million times", "player.totalManualClicks > 1e7"), new Achievement("It begins...", "Buy a first derivative", "player.buildings[0].manual.gt(0)"),
				   new Achievement("Quadratic Growth", "Buy a second derivative", "player.buildings[5].manual.gt(0)"), new Achievement("Cubic Growth", "Buy a third derivative", "player.buildings[10].manual.gt(0)"),
				   new Achievement("Quartic Growth", "Buy a fourth derivative", "player.buildings[15].manual.gt(0)"), new Achievement("Quintic Growth", "Buy a fifth derivative", "player.buildings[20].manual.gt(0)"),
				   new Achievement("Sextic Growth", "Buy a sixth derivative", "player.buildings[25].manual.gt(0)"), new Achievement("Septic Growth", "Buy a seventh derivative", "player.buildings[30].manual.gt(0)"),
				   new Achievement("Fermat's Last Theorem", "Have an Andrew Wiles", "player.buildings[9].owned.gt(0)"), new Achievement("Incompleteness Theorem", "Have a Kurt Godel", "player.buildings[14].owned.gt(0)"),
				   new Achievement("Riemann Sums", "Have a Bernhard Riemann", "player.buildings[19].owned.gt(0)"), new Achievement("Fundamental Theorem of Algebra", "Have a Carl Gauss", "player.buildings[24].owned.gt(0)"),
				   new Achievement("Euler's Identity", "Have a Leonhard Euler", "player.buildings[29].owned.gt(0)"), new Achievement("Calculus", "Have an Isaac Newton", "player.buildings[34].owned.gt(0)"),
				   new Achievement("Start From Scratch", "Do a tier 1 reset", "player.numResets[0] > 0"), new Achievement("High Tier", "Do a tier 6 reset", "player.numResets[5] > 0"),
				   new Achievement("Millionaire", "Make a million dollars in total", "player.totalMoneyEarned.greaterThan(1e6)"), new Achievement("Billionaire", "Make a billion dollars in total", "player.totalMoneyEarned.greaterThan(1e9)"),
				   new Achievement("...Quadrillionaire?", "Make a quadrillion dollars in total", "player.totalMoneyEarned.greaterThan(1e15)"), new Achievement("Decillionaire", "Make a decillion dollars in total", "player.totalMoneyEarned.greaterThan(1e33)"),
				   new Achievement("Vigintillionaire", "Make a vigintillion dollars in total", "player.totalMoneyEarned.greaterThan(1e63)"), new Achievement("Yeah this isn't a real thing", "Make a trigintillion dollars in total", "player.totalMoneyEarned.greaterThan(1e93)"),
				   new Achievement("Centillionaire", "Make a centillion dollars in total", "player.totalMoneyEarned.greaterThan(1e303)"),
				   new Achievement("Decic Growth", "Buy a tenth derivative", "player.buildings[45].manual.gt(0)"),
				   new Achievement("Fields Medal", "Have a Maryam Mirzakhani", "player.buildings[49].owned.gt(0)")],
	//settings
	sciNotation: false,
	compactTiles: false,
	pastelTiles: true,
	autoPrestige: false,

	minTickLength: 100,
	chartDelay: 10000,
	chartLength: 100,
	
	//the next two variables are erased by infini-resets
	numResets: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
	resetCurr: [new Decimal(0), new Decimal(0), new Decimal(0), new Decimal(0), new Decimal(0), new Decimal(0), new Decimal(0), new Decimal(0), new Decimal(0), new Decimal(0)],
	versionNum: versionNum
};

var resetPlayer = {
	money: new Decimal("0.1"),
	moneyPerSecond: new Decimal(0),
	netMoneyPerSecond: new Decimal(0),
	moneyPerClick: new Decimal(1),
	clickPower: 1,
	moneyPerAutoclick: new Decimal(0),
	proofs: new Decimal(0),
	proofsPerSecond: new Decimal(0),
	costPerProof: 5,
	deriv1Money: 0.05,
	buildings: freshBuildings(),
	tierUpgrades: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
	upgrades: [0, 0, 0],
	tierUpgradeCosts: [new Decimal("1e6"), new Decimal("1e9"), new Decimal("1e12"), new Decimal("1e15"), new Decimal("1e18"), new Decimal("1e21"), new Decimal("1e24"), new Decimal("1e27"), new Decimal("1e30"), new Decimal("1e33")],
	upgradeCosts: [new Decimal(100000), new Decimal(10000000), new Decimal("1e12")],
	mult: [new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1)],
	clickTracker: 0,
	updateInterval: new Decimal(1000),
	timeMult: new Decimal(1),
	resetCurrTracker: new Decimal(0),
	proofCurrPerTick: new Decimal(0),
	mathematicianCurrPerTick: 0
}

var infiniResetPlayer = {
	money: new Decimal("0.1"),
	moneyPerSecond: new Decimal(0),
	netMoneyPerSecond: new Decimal(0),
	moneyPerClick: new Decimal(1),
	clickPower: 1,
	moneyPerAutoclick: new Decimal(0),
	proofs: new Decimal(0),
	proofsPerSecond: new Decimal(0),
	costPerProof: 5,
	deriv1Money: 0.05,
	buildings: freshBuildings(),
	tierUpgrades: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
	upgrades: [0, 0, 0],
	tierUpgradeCosts: [new Decimal("1e6"), new Decimal("1e9"), new Decimal("1e12"), new Decimal("1e15"), new Decimal("1e18"), new Decimal("1e21"), new Decimal("1e24"), new Decimal("1e27"), new Decimal("1e30"), new Decimal("1e33")],
	upgradeCosts: [new Decimal(100000), new Decimal(10000000), new Decimal("1e12")],
	mult: [new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1)],
	clickTracker: 0,
	updateInterval: new Decimal(1000),
	timeMult: new Decimal(1),
	proofsToNextCurr: new Decimal("10000000000000"),
	proofsToCurrTracker: new Decimal(0),
	mathematiciansToNextCurr: new Decimal(7000000000),
	mathematiciansToNextCurrTracker: new Decimal(0),
	totalMoneyEarned: new Decimal(0),
	totalProofs: new Decimal(0),
	totalClicks: 0,
	totalManualClicks: 0,
	totalTicks: 0,
	resetCurrTracker: new Decimal(0),
	proofCurrPerTick: new Decimal(0),
	mathematicianCurrPerTick: new Decimal(0),
	resetCurrFactor: 5,
	buildingInterval: 10,
	autoclickInterval: 60,
	clicksToGain: 25,
	currBuyables: [new CurrBuyable([10, 0, 0, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 50, 0, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 100, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 100, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 0, 100, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 0, 0, 100, 0, 0, 0]),
	               new CurrBuyable([1e3, 0, 0, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 1e3, 0, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 2e3, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 5e3, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 0, 1e4, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 0, 0, 2e4, 0, 0, 0]),
				   new CurrBuyable([1e5, 0, 0, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 1e5, 0, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 2e5, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 2e5, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 0, 5e5, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 0, 0, 5e5, 0, 0, 0]),
	               new CurrBuyable([1e7, 0, 0, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 1e7, 0, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 2e7, 0, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 1e9, 0, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 0, 2e9, 0, 0, 0, 0]), new CurrBuyable([0, 0, 0, 0, 0, 5e9, 0, 0, 0]), new CurrBuyable([0, 0, 0, 0, 0, 0, 1e31, 0, 0]), new CurrBuyable([0, 0, 0, 0, 0, 0, 5e31, 0, 0]), new CurrBuyable([0, 0, 0, 0, 0, 0, 2e32, 0, 0]), new CurrBuyable([0, 0, 0, 0, 0, 0, 5e32, 0, 0])],
   	numResets: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
	resetCurr: [new Decimal(0), new Decimal(0), new Decimal(0), new Decimal(0), new Decimal(0), new Decimal(0), new Decimal(0), new Decimal(0), new Decimal(0), new Decimal(0)]
}

var versionNum = 0.40;

//these variables hold constants between plays
var upgradeCostFactor = [1.5, 100, 10];

var globalMult = [new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1), new Decimal(1)];

var numTiers = 10;
// Highest tier offered by the prestige/reset dropdowns. This lags the
// highest building tier by one: tier 10 buildings feed tier 9
// mathematicians, so a Tier 9 reset is reachable; a Tier 10 reset would
// need tier 11 buildings to feed tier 10 mathematicians. See ADDING_A_TIER.md.
var maxPrestigeTier = numTiers - 1;
var DECIMAL_FIELDS = ["money","moneyPerSecond","netMoneyPerSecond","moneyPerClick","moneyPerAutoclick","proofs","proofsPerSecond","totalMoneyEarned","totalProofs","tierUpgradeCosts[]","upgradeCosts[]","proofsToNextCurr","mathematiciansToNextCurr","resetCurrTracker","proofCurrPerTick","mathematicianCurrPerTick","resetCurr[]","mult[]","proofsToCurrTracker","mathematiciansToNextCurrTracker","updateInterval","timeMult","buildings[].owned","buildings[].manual","buildings[].moneyCost","buildings[].proofCost"];
