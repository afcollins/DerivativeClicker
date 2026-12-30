/* Todo: add more statistics, ???add upgrade paths????, add more derivatives
Rollover hilarious jokes/stats
Reset currency buyables: change click improver to reset curr buyable, ticks between builds decrease, upgrades influenced by certain buildings
*/

const D = (x) => new Decimal(x);

var player = deepObjCopy(startPlayer);

var uiSuppressed = false;

//functions that add to variables
function addMoney(money) {
	player.money = D(player.money).plus(D(money));
	if(D(money).gt(0)){
		player.totalMoneyEarned = D(player.totalMoneyEarned).plus(D(money));
	}
	if(D(player.money).lt(0)) player.money = D(0);
}

function addMoneyPerSecond(mps){
	player.moneyPerSecond = D(player.moneyPerSecond).plus(D(mps));
}

function addNetMoneyPerSecond(nmps){
	player.netMoneyPerSecond = D(player.netMoneyPerSecond).plus(D(nmps));
}

function addMoneyPerClick(mpc){
	player.moneyPerClick = D(player.moneyPerClick).plus(D(mpc));
}

function addProofs(proofs){
	var p = D(proofs).floor();
	player.proofs = D(player.proofs).plus(p);
	player.proofsToNextCurr = D(player.proofsToNextCurr).minus(p);
	player.totalProofs = D(player.totalProofs).plus(p);
	addMoney(D(p).neg().times(D(player.costPerProof)));
}

//function to display values
function displayNum(num, ifMoney){
	displayNum.suffixes = ["K", "M", "B", "T", "Qa", "Qt", "Sx", "Sp", "Oc", "Nn", "Dc", "UDc", "DDc", "TDc", "QaDc", "QtDc", "SxDc", "SpDc", "ODc", "NDc", "Vi",
						   "UVi", "DVi", "TVi", "QaVi", "QtVi", "SxVi", "SpVi", "OcVi", "NnVi", "Tg", "UTg", "DTg", "TTg", "QaTg", "QtTg", "SxTg", "SpTg", "OcTg", "NnTg", "Qd",
						   "UQd", "DQd", "TQd", "QaQd", "QtQd", "SxQd", "SpQd", "OcQd", "NnQd", "Qq", "UQq", "DQq", "TQq", "QaQq", "QtQq", "SxQq", "SpQq", "OcQq", "NnQq", "Sg"];

	var value = (num === null || typeof num === 'undefined') ? D(0) : D(num);
	var sign = value.lt(0) ? "-" : "";
	var abs = value.abs();

	function plainString(){
		if(abs.eq(0) || abs.lt("0.01")) return abs.toString();
		return abs.toFixed(2).replace(/\.?0+$/, "");
	}

	function sciString(sigFigs){
		if(abs.eq(0)) return "0";
		var exponent = Math.floor(abs.log10());
		var mantissa = abs.div(D(10).pow(exponent)).toNumber();
		return sign + mantissa.toPrecision(sigFigs) + "e" + exponent;
	}

	if(player.sciNotation){
		if(abs.lt(100000)) return sign + (ifMoney ? abs.toFixed(2) : plainString());
		return sciString(3);
	}

	if(!abs.eq(0)){
		var suffixIndex = Math.floor((Math.floor(abs.log10()) - 3) / 3);
		if(suffixIndex >= displayNum.suffixes.length) return sciString(3);
		if(suffixIndex >= -1){
			while(suffixIndex < displayNum.suffixes.length - 1 && abs.gte(D(10).pow(3 * (suffixIndex + 1) + 3).times("0.99999"))) suffixIndex++;
			while(suffixIndex >= 0 && abs.lt(D(10).pow(3 * suffixIndex + 3).times("0.99999"))) suffixIndex--;
			if(suffixIndex >= displayNum.suffixes.length) return sciString(3);
			if(suffixIndex >= 0){
				var scaled = abs.div(D(10).pow(3 * suffixIndex + 3)).toNumber().toFixed(2);
				return sign + scaled + (suffixIndex < 4 ? displayNum.suffixes[suffixIndex] : " " + displayNum.suffixes[suffixIndex]);
			}
		}
	}

	return sign + (ifMoney ? abs.toFixed(2) : plainString());
}


function trunc2(value){
	var truncated = D(value).times(100).trunc().div(100);
	if(truncated.abs().lt("1e21")) return D(truncated.toFixed(2));
	return truncated;
}

//function that recalculates the multipliers associated with upgrades
function calcMult(mult){
	var index = mult - 1;
	calcMult.factors = [0.0005, 0.002, 0.005, 0.01, 0.02, 0.04, 0.06, 0.08, 0.1, 0.12];
	var totalBuildings = D(0);

	for(var i = mult*5 - 5; i < mult*5; i++){
		totalBuildings = totalBuildings.plus(player.buildings[i].manual);
	}

	player.mult[index] = D(10000).plus(D(player.tierUpgrades[index]).times(calcMult.factors[index]).times(totalBuildings).times(10000)).round().div(10000);
}

function calcGlobalMult(){
	for(var i = 0; i < globalMult.length; i++){
		globalMult[i] = D(player.resetCurr[i]).times("0.01").plus(1).times(100).round().div(100);
	}
}

//function that calculates price of buying multiple buildings at once
function calcTotalPrice(price, factor, number){
	return D(price).times(D(factor).pow(number).minus(1).div(D(factor).minus(1)));
}

//largest n >= 0 whose total price does not exceed budget; costFn defaults to the geometric series
function maxAffordable(price, factor, budget, costFn){
	var basePrice = D(price);
	var budgetValue = D(budget);
	var growth = D(factor);
	var totalCost = costFn || function(n){ return calcTotalPrice(basePrice, growth, n); };
	if(basePrice.lte(0)) return Infinity;
	if(budgetValue.lt(basePrice)) return 0;
	if(growth.lte(1)){
		var flat = Math.floor(budgetValue.div(basePrice).toNumber());
		return isFinite(flat) && flat > 0 ? flat : 0;
	}
	var n = Math.floor(budgetValue.times(growth.minus(1)).div(basePrice).plus(1).log10() / growth.log10());
	if(!isFinite(n) || n < 0) n = 0;
	var guard = 0;
	while(n > 0 && totalCost(n).gt(budgetValue) && guard++ < 10000) n--;
	guard = 0;
	while(totalCost(n + 1).lte(budgetValue) && guard++ < 10000) n++;
	return n;
}

function checkAchievement(index){
	var achievement = player.achievements[index];
	if(achievement.achieved) return;
	else{
		if(achievement.condition()){
			achievement.achieved = true;
			achievement.time = new Date();
		}
	}
}

//function that allows number to buy to be adjusted
function getNumToBuy(num){
    var activeTab = $("#tabs").tabs("option", "active");
	if(num === -1){
		player.numToBuy = "Max";
	}
	else{
		var newNum = parseInt(num);
		if(!isNaN(newNum) && newNum > 0){
			player.numToBuy = newNum;
		}
	}
    $("#currentNumToBuy").html(player.numToBuy);
	$("#currentNumToBuy2").html(player.numToBuy);
	if(activeTab == 0) updateInventory();
}

function factorial(n){
	if(n <= 1) return 1;
	return n*factorial(n-1);
}

function cloneFunc(someFunc) {
    var someFuncAsText = someFunc.toString();

    return new Function
    (
        /\(([\s\S]*?)\)/.exec(someFunc)[1],
        someFuncAsText.substring(someFuncAsText.indexOf("{") + 1, someFuncAsText.lastIndexOf("}"))
    );
}

function deepObjCopy (dupeObj) {
    if (dupeObj instanceof Decimal) return new Decimal(dupeObj);
    if (dupeObj === null) return null;
    if (dupeObj instanceof Date) return new Date(dupeObj.getTime());
    var retObj = new Object();
    if (typeof(dupeObj) == 'object') {
        if (typeof(dupeObj.length) != 'undefined')
            var retObj = new Array();
        for (var objInd in dupeObj) {   
            if (typeof(dupeObj[objInd]) == 'object') {
                retObj[objInd] = deepObjCopy(dupeObj[objInd]);
            } else if(typeof(dupeObj[objInd]) == 'function') {
            	retObj[objInd] = cloneFunc(dupeObj[objInd]);
            } else if (typeof(dupeObj[objInd]) == 'string') {
                retObj[objInd] = dupeObj[objInd];
            } else if (typeof(dupeObj[objInd]) == 'number') {
                retObj[objInd] = dupeObj[objInd];
            } else if (typeof(dupeObj[objInd]) == 'boolean') {
                ((dupeObj[objInd] == true) ? retObj[objInd] = true : retObj[objInd] = false);
            }
        }
    }
    return retObj;
}

//functions that handle saving
function init(){
	player = deepObjCopy(startPlayer);
};

function forEachDecimalField(obj, callback){
	if(!obj || typeof obj != 'object' || typeof DECIMAL_FIELDS == 'undefined') return;
	for(var f = 0; f < DECIMAL_FIELDS.length; f++){
		applyDecimalPath(obj, DECIMAL_FIELDS[f].split('.'), callback);
	}
}

function applyDecimalPath(obj, parts, callback){
	if(!obj || typeof obj != 'object' || parts.length === 0) return;
	var part = parts[0];
	var isArray = part.slice(-2) === '[]';
	var key = isArray ? part.slice(0, -2) : part;
	if(parts.length === 1){
		if(isArray){
			var arr = obj[key];
			if(Array.isArray(arr)){
				for(var i = 0; i < arr.length; i++) arr[i] = callback(arr[i]);
			}
		}
		else if(key in obj){
			obj[key] = callback(obj[key]);
		}
		return;
	}
	var next = obj[key];
	if(isArray){
		if(Array.isArray(next)){
			for(var i = 0; i < next.length; i++) applyDecimalPath(next[i], parts.slice(1), callback);
		}
	}
	else{
		applyDecimalPath(next, parts.slice(1), callback);
	}
}

function isFiniteDecimal(d){
	return d instanceof Decimal && isFinite(d.m) && isFinite(d.e) && d.e < 9e15;
}

function wrapDecimalFields(obj){
	forEachDecimalField(obj, function(value){
		if(value === null || typeof value === 'undefined') return D(0);
		var wrapped = D(value);
		return isFiniteDecimal(wrapped) ? wrapped : D(0);
	});
	if(obj && typeof obj.proofsToCurrTracker !== 'undefined') obj.proofsToCurrTracker = D(obj.proofsToCurrTracker).min(D("1e6"));
	if(obj && typeof obj.mathematiciansToNextCurrTracker !== 'undefined') obj.mathematiciansToNextCurrTracker = D(obj.mathematiciansToNextCurrTracker).min(D("1e6"));
	if(obj && typeof obj.timeMult !== 'undefined' && (!isFiniteDecimal(D(obj.timeMult)) || D(obj.timeMult).eq(0))) obj.timeMult = D(1);
	if(obj && typeof obj.updateInterval !== 'undefined' && (!isFiniteDecimal(D(obj.updateInterval)) || D(obj.updateInterval).eq(0))) obj.updateInterval = D(1000);
	if(obj && Array.isArray(obj.buildings)){
		for(var i = 0; i < obj.buildings.length; i++){
			var building = obj.buildings[i];
			if(building && typeof building.owned !== 'undefined') building.owned = D(building.owned).floor();
			if(building && typeof building.manual !== 'undefined') building.manual = D(building.manual).floor();
		}
	}
	return obj;
}

function serializePlayer() {
	var clone = deepObjCopy(player);
	forEachDecimalField(clone, function(value){
		return (value instanceof Decimal) ? value.toString() : value;
	});
	return clone;
}

function deserializePlayer(data) {
	return wrapDecimalFields(deepObjCopy(data));
}

function save() {
	localStorage.setItem("playerStored", JSON.stringify(serializePlayer()));
	localStorage.setItem("enableChart", JSON.stringify(enableChart));
	
	var d = new Date();
	$("#lastSave").html(d.toLocaleTimeString());
	
	ga('send', 'event', 'save', 'click', 'save'); //analytics
}

function load() {
	$.extend(true, player, JSON.parse(localStorage.getItem("playerStored")));
	wrapDecimalFields(player);
	enableChart = JSON.parse(localStorage.getItem("enableChart"));
}

function wipe() {
	var confirmation = confirm("Are you sure you want to permanently erase your savefile?");
	if(confirmation === true){
		init();
		localStorage.setItem("playerStored", JSON.stringify(serializePlayer()));
		calcGlobalMult();
		$("#achievementContainer").html("");
		
		updateAll();
		$("#currentNumToBuy").html(player.numToBuy);
	}
}

function exportSave() {
	var exportText = btoa(JSON.stringify(serializePlayer()));
	
	$("#exportSaveContents").toggle();
	$("#exportSaveText").val(exportText);
	$("#exportSaveText").select();
}

function importSave(){
	var importText = prompt("Paste the text you were given by the export save dialog here.\n" +
								"Warning: this will erase your current save!");
	if(importText){
		init();
		$.extend(true, player, JSON.parse(atob(importText)));
		wrapDecimalFields(player);
		versionControl(true);
		fixJSON();
		save();
		calcGlobalMult();
		$("#currentNumToBuy").html(player.numToBuy);
		
		updateAll();
	}
}

function fixJSON(){
	for(var i = 0; i < player.achievements.length; i++){
		if(typeof(player.achievements[i].time) != 'undefined'){
			player.achievements[i].time = new Date(player.achievements[i].time);
		}
	}
}

function toggleSciNotation(){
	player.sciNotation = !player.sciNotation;
	updateResetCurrBuyablesTitles();
    updateResetCurrBuyables();
}

function toggleCompactTiles(){
	player.compactTiles = !player.compactTiles;
	updateInventory();
}

function applyPastelClass(){
	$("body").toggleClass("pastel", player.pastelTiles !== false);
}

function toggleAutoPrestige(){
	player.autoPrestige = !player.autoPrestige;
	syncAutoPrestigeButton();
}

function syncMainResetGain(){
	$("#resetGainMain").html("Tier 1 currency to gain: " + displayNum(player.resetCurrTracker, false));
}

function syncAutoPrestigeButton(){
	$("#autoPrestigeBtn").html(player.autoPrestige ? "Auto-Prestige: On" : "Auto-Prestige: Off");
}

var AUTO_PRESTIGE_MIN_GAIN = D("1e6");

function autoPrestigeCheck(){
	if(!player.autoPrestige) return;
	var tier = maxPrestigeTier; // prestige lags building tiers by one (see data.js)
	while(tier > 1 && D(player.buildings[4 + 5 * (tier - 1)].owned).lt("7000000000")) tier--;
	if(!D(player.buildings[4 + 5 * (tier - 1)].owned).gte("7000000000")) return;
	var gain = (tier == 1) ? D(player.resetCurrTracker) : D(player.resetCurr[tier - 2]).div(player.resetCurrFactor).floor();
	if(gain.gte(AUTO_PRESTIGE_MIN_GAIN)) reset(tier, true);
}

function togglePastelTiles(){
	player.pastelTiles = !(player.pastelTiles !== false);
	applyPastelClass();
}

function setMinTickLength(){
    var minTickLength;
    do{
        minTickLength = prompt("Enter a new minimum tick length between 10 and 1000 (noninclusive).");
    } while((minTickLength >= 1000 || minTickLength <= 10) && minTickLength != null)
    
    if(minTickLength == null) return;
    
    player.minTickLength = minTickLength;
    player.timeMult = D(1);
    while(D(player.updateInterval).times(player.timeMult).lt(player.minTickLength)) player.timeMult = D(player.timeMult).times(1000).div(player.minTickLength);
    $("#minTickLength").html(minTickLength);
}

function ifMoreDerivs(tier){
	if(player.numResets[tier - 1] == 0 && tier <= 3) return "Access to another derivative.\n"
	return "";
}

function reset(tier, autoPrestigeFlag) {
	var index = tier - 1;
	
	if(D(player.buildings[4 + 5 * index].owned).lt("7000000000")){
		alert("You must have" + displayNum(7e9, false) + "mathematicians of tier " + tier + " to do this!")
	}
	else{
		var confirmationText = "Are you sure you want to reset? You will gain: \n";
		
		confirmationText += (displayNum(player.resetCurrTracker, false) + " tier 1 reset currency.\n");
		if(tier > 1){
			for(var i = 1; i < tier; i++){
				confirmationText += (displayNum(D(player.resetCurr[i- 1]).div(player.resetCurrFactor).floor(), false) + " tier " + (i + 1) + " reset currency.\n");
				confirmationText += ("At the cost of " + displayNum(D(player.resetCurr[i - 1]).div(player.resetCurrFactor).floor().times(player.resetCurrFactor), false) + " tier " + i + " reset currency.\n");
			}
		}
				
		confirmationText += "\n\nYes, I know this looks pretty awful. If you have any ideas on how to restructure the text here I\'m all ears."
		
		var confirmation = autoPrestigeFlag ? true : confirm(confirmationText);
		
		if(confirmation === true){
			player.numResets[index]++;
			if(tier > 1){
				for(var i = index; i > 0; i--){
					var conversionGain = D(player.resetCurr[i - 1]).div(player.resetCurrFactor).floor();
					player.resetCurr[i] = D(player.resetCurr[i]).plus(conversionGain);
					player.resetCurr[i - 1] = D(player.resetCurr[i - 1]).minus(conversionGain.times(player.resetCurrFactor));
				}
			}
			player.resetCurr[0] = D(player.resetCurr[0]).plus(player.resetCurrTracker);
			calcGlobalMult();
			
			//resets variables that are erased by reset
			$.extend(true, player, deepObjCopy(resetPlayer));
			
			if(player.currBuyables[3].owned){
				for (var i = 0; i < player.buildings.length; i++){
					player.buildings[i].factor = 1 + (player.buildings[i].factor - 1) / 1.1;
				}
				if(player.currBuyables[4].owned){
					for (var i = 0; i < player.buildings.length; i++){
						player.buildings[i].factor = 1 + (player.buildings[i].factor - 1) / 1.1;
					}
					if(player.currBuyables[5].owned){
						for (var i = 0; i < player.buildings.length; i++){
							player.buildings[i].factor = 1 + (player.buildings[i].factor - 1) / 1.1;
						}
					}
				}
			}
			updateAll();
			
			ga('send', 'event', 'reset', 'click', 'reset'); //analytics
		}
	}
}

function infiniReset(){
	if(!player.infiniResetDone){
		alert("You have reached infinite money! This automatically triggers an infini-reset, and unlocks a new tab in the interface."
				+"\n This will happen automatically in the future.");
		player.infiniResetDone = true;
	}
	
	$.extend(true, player, deepObjCopy(infiniResetPlayer));
	player.infiniCurr++;
	
	for(i = 1; i <= numTiers; i++){
		calcMult(i);
	}
	calcGlobalMult();
	updateAll();
}


//templates
var moneyTableTemplate = _.template($("#moneyTableTemplate").html());
var inventoryTemplate = _.template($("#inventoryTemplate").html());
var row5Template = _.template($("#row5Template").html())
var row6Template = _.template($("#row6Template").html())
var row7Template = _.template($("#row7Template").html())
var row8Template = _.template($("#row8Template").html())
var row9Template = _.template($("#row9Template").html())
var row10Template = _.template($("#row10Template").html())
var upgradesTemplate = _.template($("#upgradesTemplate").html());
var statsTemplate = _.template($("#statsTemplate").html());
var prestigeTemplate = _.template($("#prestigeTemplate").html());
var infiniTemplate = _.template($("#infiniTemplate").html());

//functions that update stuff onscreen
function updateMoney() {
	syncMainResetGain();
	var newMoneyTable = moneyTableTemplate({money: displayNum(player.money, true), moneyPerSecond: displayNum(player.moneyPerSecond, true), netMoneyPerSecond: displayNum(player.netMoneyPerSecond, true), 
											proofs: displayNum(player.proofs, false), proofsPerSecond: displayNum(player.proofsPerSecond, false), moneyPerClick: displayNum(D(player.moneyPerClick).times(player.clickPower), true),
											tickLength: D(player.updateInterval).times(player.timeMult).round().toString(), timeMult: displayNum(player.timeMult, true), moneyPerAutoclick: displayNum(player.moneyPerAutoclick, true)});

	$("#info").html(newMoneyTable);
}

function updateInventory() {
	var d2 = function(value, ifMoney){ return displayNum(trunc2(value), ifMoney); };
	$("#tableContainer").toggleClass("compactTiles", !!player.compactTiles);
	var firstRows = inventoryTemplate({compactTiles: player.compactTiles, deriv1Owned: d2(D(player.buildings[0].owned).floor(), false), deriv1Cost: d2(player.buildings[0].moneyCost, true), deriv1Manual: d2(D(player.buildings[0].manual).floor(), false), deriv1Power: d2(D("0.05").times(player.mult[0]).times(globalMult[0]), true),
										deriv2Owned: d2(D(player.buildings[5].owned).floor(), false), deriv2Cost: d2(player.buildings[5].moneyCost, true), deriv2Manual: d2(D(player.buildings[5].manual).floor(), false), deriv2Power: d2(D(player.mult[1]).times(globalMult[1]).round(), false),
										deriv3Owned: d2(D(player.buildings[10].owned).floor(), false), deriv3Cost: d2(player.buildings[10].moneyCost, true), deriv3Manual: d2(D(player.buildings[10].manual).floor(), false), deriv3Power: d2(D(player.mult[2]).times(globalMult[2]).round(), false),
										deriv4Owned: d2(D(player.buildings[15].owned).floor(), false), deriv4MoneyCost: d2(player.buildings[15].moneyCost, true), deriv4WidgetCost: d2(player.buildings[15].proofCost, false), deriv4Manual: d2(D(player.buildings[15].manual).floor(), false), deriv4Power: d2(D(player.mult[3]).times(globalMult[3]).round(), false),
										combinatoricsOwned: d2(D(player.buildings[1].owned).floor(), false), combinatoricsCost: d2(player.buildings[1].moneyCost, true), combinatoricsManual: d2(D(player.buildings[1].manual).floor(), false), combinatoricsPower: d2(D(player.mult[0]).times(globalMult[0]).round(), false),
										probabilityOwned: d2(D(player.buildings[6].owned).floor(), false), probabilityCost: d2(player.buildings[6].moneyCost, true), probabilityManual: d2(D(player.buildings[6].manual).floor(), false), probabilityPower: d2(D(player.mult[1]).times(globalMult[1]).round(), false),
										numberTheoryOwned: d2(D(player.buildings[11].owned).floor(), false), numberTheoryCost: d2(player.buildings[11].moneyCost, true), numberTheoryManual: d2(D(player.buildings[11].manual).floor(), false), numberTheoryPower: d2(D(player.mult[2]).times(globalMult[2]).round(), false),
										calculusOwned: d2(D(player.buildings[16].owned).floor(), false), calculusCost: d2(player.buildings[16].moneyCost, true), calculusManual: d2(D(player.buildings[16].manual).floor(), false), calculusPower: d2(D(player.mult[3]).times(globalMult[3]).round(), false),
										computerOwned: d2(D(player.buildings[2].owned).floor(), false), computerCost: d2(player.buildings[2].proofCost, false), computerManual: d2(D(player.buildings[2].manual).floor(), false), computerPower: d2(D(2).times(player.mult[0]).times(globalMult[0]), true),
										assemblyLineOwned: d2(D(player.buildings[7].owned).floor(), false), assemblyLineCost: d2(player.buildings[7].proofCost, false), assemblyLineManual: d2(D(player.buildings[7].manual).floor(), false), assemblyLinePower: d2(D(3).times(player.mult[1]).times(globalMult[1]).round(), false),
										factoryOwned: d2(D(player.buildings[12].owned).floor(), false), factoryCost: d2(player.buildings[12].proofCost, false), factoryManual: d2(D(player.buildings[12].manual).floor(), false), factoryPower: d2(D(3).times(player.mult[2]).times(globalMult[2]).round(), false),
										factoryArchitectOwned: d2(D(player.buildings[17].owned).floor(), false), factoryArchitectCost: d2(player.buildings[17].proofCost, false), factoryArchitectManual: d2(D(player.buildings[17].manual).floor(), false), factoryArchitectPower: d2(D(3).times(player.mult[3]).times(globalMult[3]).round(), false),
										highSchoolerOwned: d2(D(player.buildings[3].owned).floor(), false), highSchoolerCost: d2(player.buildings[3].moneyCost, true), highSchoolerManual: d2(D(player.buildings[3].manual).floor(), false), highSchoolerPower: d2(D("0.1").times(player.mult[0]).times(globalMult[0]), true),
										undergraduateOwned: d2(D(player.buildings[8].owned).floor(), false), undergraduateCost: d2(player.buildings[8].moneyCost, true), undergraduateManual: d2(D(player.buildings[8].manual).floor(), false), undergraduatePower: d2(D(player.mult[1]).times(globalMult[1]).round(), false),
										graduateStudentOwned: d2(D(player.buildings[13].owned).floor(), false), graduateStudentCost: d2(player.buildings[13].moneyCost, true), graduateStudentManual: d2(D(player.buildings[13].manual).floor(), false), graduateStudentPower: d2(D(player.mult[2]).times(globalMult[2]).round(), false),
										postdocOwned: d2(D(player.buildings[18].owned).floor(), false), postdocCost: d2(player.buildings[18].moneyCost, true), postdocManual: d2(D(player.buildings[18].manual).floor(), false), postdocPower: d2(D(player.mult[3]).times(globalMult[3]).round(), false),
										mathematicianOwned: d2(D(player.buildings[4].owned).floor(), false), mathematicianCost: d2(player.buildings[4].moneyCost, true), mathematicianManual: d2(D(player.buildings[4].manual).floor(), false),
										andrewWilesOwned: d2(D(player.buildings[9].owned).floor(), false), andrewWilesCost: d2(player.buildings[9].moneyCost, true), andrewWilesManual: d2(D(player.buildings[9].manual).floor(), false), andrewWilesPower: d2(D(player.mult[1]).times(globalMult[1]).round(), false),
										kurtGodelOwned: d2(D(player.buildings[14].owned).floor(), false), kurtGodelCost: d2(player.buildings[14].moneyCost, true), kurtGodelManual: d2(D(player.buildings[14].manual).floor(), false), kurtGodelPower: d2(D(player.mult[2]).times(globalMult[2]).round(), false),
										georgRiemannOwned: d2(D(player.buildings[19].owned).floor(), false), georgRiemannCost: d2(player.buildings[19].moneyCost, true), georgRiemannManual: d2(D(player.buildings[19].manual).floor(), false), georgRiemannPower: d2(D(player.mult[3]).times(globalMult[3]).round(), false),
										clicksToGain: player.clicksToGain, buildingPeriod: player.buildingInterval});
	
	var row5 = row5Template({compactTiles: player.compactTiles, deriv5Owned: d2(D(player.buildings[20].owned).floor(), false), deriv5MoneyCost: d2(player.buildings[20].moneyCost, true), deriv5ProofCost: d2(player.buildings[20].proofCost, true), deriv5Manual: d2(D(player.buildings[20].manual).floor(), false), deriv5Power: d2(D(player.mult[4]).times(globalMult[4]).round(), false),
										algebraOwned: d2(D(player.buildings[21].owned).floor(), false), algebraCost: d2(player.buildings[21].moneyCost, true), algebraManual: d2(D(player.buildings[21].manual).floor(), false), algebraPower: d2(D(player.mult[4]).times(globalMult[4]).round(), false),
										designSchoolOwned: d2(D(player.buildings[22].owned).floor(), false), designSchoolCost: d2(player.buildings[22].proofCost, true), designSchoolManual: d2(D(player.buildings[22].manual).floor(), false), designSchoolPower: d2(D(3).times(player.mult[4]).times(globalMult[4]).round(), false),
										researchScientistOwned: d2(D(player.buildings[23].owned).floor(), false), researchScientistCost: d2(player.buildings[23].moneyCost, true), researchScientistManual: d2(D(player.buildings[23].manual).floor(), false), researchScientistPower: d2(D(player.mult[4]).times(globalMult[4]).round(), false),
										carlGaussOwned: d2(D(player.buildings[24].owned).floor(), false), carlGaussCost: d2(player.buildings[24].moneyCost, true), carlGaussManual: d2(D(player.buildings[24].manual).floor(), false), carlGaussPower: d2(D(player.mult[4]).times(globalMult[4]).round(), false),
										clicksToGain: player.clicksToGain, buildingPeriod: player.buildingInterval});
										
	var row6 = row6Template({compactTiles: player.compactTiles, deriv6Owned: d2(D(player.buildings[25].owned).floor(), false), deriv6MoneyCost: d2(player.buildings[25].moneyCost, true), deriv6ProofCost: d2(player.buildings[25].proofCost, true), deriv6Manual: d2(D(player.buildings[25].manual).floor(), false), deriv6Power: d2(D(player.mult[5]).times(globalMult[5]).round(), false),
										geometryOwned: d2(D(player.buildings[26].owned).floor(), false), geometryCost: d2(player.buildings[26].moneyCost, true), geometryManual: d2(D(player.buildings[26].manual).floor(), false), geometryPower: d2(D(player.mult[5]).times(globalMult[5]).round(), false),
										deanArchitectureOwned: d2(D(player.buildings[27].owned).floor(), false), deanArchitectureCost: d2(player.buildings[27].proofCost, true), deanArchitectureManual: d2(D(player.buildings[27].manual).floor(), false), deanArchitecturePower: d2(D(3).times(player.mult[5]).times(globalMult[5]).round(), false),
										labManagerOwned: d2(D(player.buildings[28].owned).floor(), false), labManagerCost: d2(player.buildings[28].moneyCost, true), labManagerManual: d2(D(player.buildings[28].manual).floor(), false), labManagerPower: d2(D(player.mult[5]).times(globalMult[5]).round(), false),
										leonhardEulerOwned: d2(D(player.buildings[29].owned).floor(), false), leonhardEulerCost: d2(player.buildings[29].moneyCost, true), leonhardEulerManual: d2(D(player.buildings[29].manual).floor(), false), leonhardEulerPower: d2(D(player.mult[5]).times(globalMult[5]).round(), false),
										clicksToGain: player.clicksToGain, buildingPeriod: player.buildingInterval});
										
	var row7 = row7Template({compactTiles: player.compactTiles, deriv7Owned: d2(D(player.buildings[30].owned).floor(), false), deriv7MoneyCost: d2(player.buildings[30].moneyCost, true), deriv7ProofCost: d2(player.buildings[30].proofCost, true), deriv7Manual: d2(D(player.buildings[30].manual).floor(), false), deriv7Power: d2(D(player.mult[6]).times(globalMult[6]).round(), false),
										arithmeticOwned: d2(D(player.buildings[31].owned).floor(), false), arithmeticCost: d2(player.buildings[31].moneyCost, true), arithmeticManual: d2(D(player.buildings[31].manual).floor(), false), arithmeticPower: d2(D(player.mult[6]).times(globalMult[6]).round(), false),
										chancellorOwned: d2(D(player.buildings[32].owned).floor(), false), chancellorCost: d2(player.buildings[32].proofCost, true), chancellorManual: d2(D(player.buildings[32].manual).floor(), false), chancellorPower: d2(D(3).times(player.mult[6]).times(globalMult[6]).round(), false),
										researchLabOwned: d2(D(player.buildings[33].owned).floor(), false), researchLabCost: d2(player.buildings[33].moneyCost, true), researchLabManual: d2(D(player.buildings[33].manual).floor(), false), researchLabPower: d2(D(player.mult[6]).times(globalMult[6]).round(), false),
										isaacNewtonOwned: d2(D(player.buildings[34].owned).floor(), false), isaacNewtonCost: d2(player.buildings[34].moneyCost, true), isaacNewtonManual: d2(D(player.buildings[34].manual).floor(), false), isaacNewtonPower: d2(D(player.mult[6]).times(globalMult[6]).round(), false),
										clicksToGain: player.clicksToGain, buildingPeriod: player.buildingInterval});
	
	var row8 = row8Template({compactTiles: player.compactTiles, deriv8Owned: d2(D(player.buildings[35].owned).floor(), false), deriv8MoneyCost: d2(player.buildings[35].moneyCost, true), deriv8ProofCost: d2(player.buildings[35].proofCost, true), deriv8Manual: d2(D(player.buildings[35].manual).floor(), false), deriv8Power: d2(D(player.mult[7]).times(globalMult[7]).round(), false),
										topologyOwned: d2(D(player.buildings[36].owned).floor(), false), topologyCost: d2(player.buildings[36].moneyCost, true), topologyManual: d2(D(player.buildings[36].manual).floor(), false), topologyPower: d2(D(player.mult[7]).times(globalMult[7]).round(), false),
										nationalAcademyOwned: d2(D(player.buildings[37].owned).floor(), false), nationalAcademyCost: d2(player.buildings[37].proofCost, false), nationalAcademyManual: d2(D(player.buildings[37].manual).floor(), false), nationalAcademyPower: d2(D(3).times(player.mult[7]).times(globalMult[7]).round(), false),
										researchInstituteOwned: d2(D(player.buildings[38].owned).floor(), false), researchInstituteCost: d2(player.buildings[38].moneyCost, true), researchInstituteManual: d2(D(player.buildings[38].manual).floor(), false), researchInstitutePower: d2(D(player.mult[7]).times(globalMult[7]).round(), false),
										hilbertOwned: d2(D(player.buildings[39].owned).floor(), false), hilbertCost: d2(player.buildings[39].moneyCost, true), hilbertManual: d2(D(player.buildings[39].manual).floor(), false), hilbertPower: d2(D(player.mult[7]).times(globalMult[7]).round(), false),
										clicksToGain: player.clicksToGain, buildingPeriod: player.buildingInterval});

	var row9 = row9Template({compactTiles: player.compactTiles, deriv9Owned: d2(D(player.buildings[40].owned).floor(), false), deriv9MoneyCost: d2(player.buildings[40].moneyCost, true), deriv9ProofCost: d2(player.buildings[40].proofCost, true), deriv9Manual: d2(D(player.buildings[40].manual).floor(), false), deriv9Power: d2(D(player.mult[8]).times(globalMult[8]).round(), false),
										analysisOwned: d2(D(player.buildings[41].owned).floor(), false), analysisCost: d2(player.buildings[41].moneyCost, true), analysisManual: d2(D(player.buildings[41].manual).floor(), false), analysisPower: d2(D(player.mult[8]).times(globalMult[8]).round(), false),
										globalConsortiumOwned: d2(D(player.buildings[42].owned).floor(), false), globalConsortiumCost: d2(player.buildings[42].proofCost, false), globalConsortiumManual: d2(D(player.buildings[42].manual).floor(), false), globalConsortiumPower: d2(D(3).times(player.mult[8]).times(globalMult[8]).round(), false),
										thinkTankOwned: d2(D(player.buildings[43].owned).floor(), false), thinkTankCost: d2(player.buildings[43].moneyCost, true), thinkTankManual: d2(D(player.buildings[43].manual).floor(), false), thinkTankPower: d2(D(player.mult[8]).times(globalMult[8]).round(), false),
										noetherOwned: d2(D(player.buildings[44].owned).floor(), false), noetherCost: d2(player.buildings[44].moneyCost, true), noetherManual: d2(D(player.buildings[44].manual).floor(), false), noetherPower: d2(D(player.mult[8]).times(globalMult[8]).round(), false),
										clicksToGain: player.clicksToGain, buildingPeriod: player.buildingInterval});

	var row10 = row10Template({compactTiles: player.compactTiles, deriv10Owned: d2(D(player.buildings[45].owned).floor(), false), deriv10MoneyCost: d2(player.buildings[45].moneyCost, true), deriv10ProofCost: d2(player.buildings[45].proofCost, true), deriv10Manual: d2(D(player.buildings[45].manual).floor(), false), deriv10Power: d2(D(player.mult[9]).times(globalMult[9]).round(), false),
										setTheoryOwned: d2(D(player.buildings[46].owned).floor(), false), setTheoryCost: d2(player.buildings[46].moneyCost, true), setTheoryManual: d2(D(player.buildings[46].manual).floor(), false), setTheoryPower: d2(D(player.mult[9]).times(globalMult[9]).round(), false),
										worldUniversityOwned: d2(D(player.buildings[47].owned).floor(), false), worldUniversityCost: d2(player.buildings[47].proofCost, false), worldUniversityManual: d2(D(player.buildings[47].manual).floor(), false), worldUniversityPower: d2(D(3).times(player.mult[9]).times(globalMult[9]).round(), false),
										innovationLabOwned: d2(D(player.buildings[48].owned).floor(), false), innovationLabCost: d2(player.buildings[48].moneyCost, true), innovationLabManual: d2(D(player.buildings[48].manual).floor(), false), innovationLabPower: d2(D(player.mult[9]).times(globalMult[9]).round(), false),
										mirzakhaniOwned: d2(D(player.buildings[49].owned).floor(), false), mirzakhaniCost: d2(player.buildings[49].moneyCost, true), mirzakhaniManual: d2(D(player.buildings[49].manual).floor(), false), mirzakhaniPower: d2(D(player.mult[9]).times(globalMult[9]).round(), false),
										clicksToGain: player.clicksToGain, buildingPeriod: player.buildingInterval});

	$("#firstRows").html(firstRows);
	if(ifUnlockedTier(5)) $("#row5").html(row5);
	else $("#row5").html(null);
	if(ifUnlockedTier(6)) $("#row6").html(row6);
	else $("#row6").html(null);
	if(ifUnlockedTier(7)) $("#row7").html(row7);
	else $("#row7").html(null);
	if(ifUnlockedTier(8)) $("#row8").html(row8);
	else $("#row8").html(null);
	if(ifUnlockedTier(9)) $("#row9").html(row9);
	else $("#row9").html(null);
	if(ifUnlockedTier(10)) $("#row10").html(row10);
	else $("#row10").html(null);
	
	//updates whether buttons are lit using a list of buttons	
	var buttonList = jQuery.makeArray($("#tableContainer div table tr .button"));
	
	if(player.numToBuy == "Max"){
		for(var i = 0; i < buttonList.length; i++){
			if(D(player.money).lt(player.buildings[i].moneyCost) || D(player.proofs).lt(player.buildings[i].proofCost)){
				buttonList[i].className = "button";
			}
			else{
				buttonList[i].className = "buttonLit";
			}
		}
	}
	else{
		for(var i = 0; i < buttonList.length; i++){
			var moneyCost = calcTotalPrice(player.buildings[i].moneyCost, player.buildings[i].factor, player.numToBuy);
			var proofCost = calcTotalPrice(player.buildings[i].proofCost, player.buildings[i].factor, player.numToBuy);
			if(D(player.money).lt(moneyCost) || D(player.proofs).lt(proofCost)){
				buttonList[i].className = "button";
			}
			else{
				buttonList[i].className = "buttonLit";
			}
		}
	}
}

function updateStats(){
	var newStats = statsTemplate({totalMoneyEarned: displayNum(player.totalMoneyEarned, true), totalProofs: displayNum(player.totalProofs, false),
								totalClicks: displayNum(player.totalClicks, false), totalManualClicks: displayNum(player.totalManualClicks, false), 
								totalTicks: displayNum(player.totalTicks, false), timeMult: displayNum(player.timeMult, false),
								totalCurrByProof: displayNum(player.proofsToCurrTracker,false),
								totalCurrByMaths: displayNum(player.mathematiciansToNextCurrTracker,false),
								totalResetCurr: displayNum(D(player.mathematiciansToNextCurrTracker).plus(player.proofsToCurrTracker),false)
								});
  
	$("#statContainer").html(newStats);
}

function updateAchievements(){
	var cheevList = jQuery.makeArray($("#achievementContainer .achievement"));
	var cheevIndex = 0;
	var changed = false;
	for(var i = 0; i < player.achievements.length; i++){
		var achievement = player.achievements[i];
		checkAchievement(i);
		if(achievement.achieved){
			if(typeof(cheevList[cheevIndex]) == 'undefined' || achievement.name != cheevList[cheevIndex].innerHTML){
				var element = document.createElement("div");
				element.setAttribute("class", "achievement");
				var tooltip = achievement.text + "<br />Earned at " + achievement.time.toLocaleTimeString() + " " + achievement.time.toLocaleDateString();
				$(element).tooltipster({content: tooltip, theme: 'tooltipster-noir', contentAsHTML: true, delay: 0, speed: 200});
				element.innerHTML = achievement.name;
				cheevList.splice(cheevIndex, 0, element);
				changed = true;
			}
			cheevIndex++;
		}
	}
	if(changed){
		for(var i = 0; i < cheevList.length; i++){
			document.getElementById("achievementContainer").appendChild(cheevList[i]);
		}
	}
	
	$("#numAchievementsEarned").html(cheevList.length);
	$("#numAchievementsTotal").html(player.achievements.length);
}

function updatePrestige(){
	syncAutoPrestigeButton();
	syncMainResetGain();
	var newPrestige = prestigeTemplate({tier1Resets: player.numResets[0], tier1ResetCurr: displayNum(player.resetCurr[0], false), tier1GlobalMult: displayNum(globalMult[0], false), tier1CurrTracker: displayNum(player.resetCurrTracker, false),
										tier2Resets: player.numResets[1], tier2ResetCurr: displayNum(player.resetCurr[1], false), tier2GlobalMult: displayNum(globalMult[1], false), tier2CurrTracker: displayNum(D(player.resetCurr[0]).div(player.resetCurrFactor).floor(), false),
										tier3Resets: player.numResets[2], tier3ResetCurr: displayNum(player.resetCurr[2], false), tier3GlobalMult: displayNum(globalMult[2], false), tier3CurrTracker: displayNum(D(player.resetCurr[1]).div(player.resetCurrFactor).floor(), false),
										tier4Resets: player.numResets[3], tier4ResetCurr: displayNum(player.resetCurr[3], false), tier4GlobalMult: displayNum(globalMult[3], false), tier4CurrTracker: displayNum(D(player.resetCurr[2]).div(player.resetCurrFactor).floor(), false),
										tier5Resets: player.numResets[4], tier5ResetCurr: displayNum(player.resetCurr[4], false), tier5GlobalMult: displayNum(globalMult[4], false), tier5CurrTracker: displayNum(D(player.resetCurr[3]).div(player.resetCurrFactor).floor(), false),
										tier6Resets: player.numResets[5], tier6ResetCurr: displayNum(player.resetCurr[5], false), tier6GlobalMult: displayNum(globalMult[5], false), tier6CurrTracker: displayNum(D(player.resetCurr[4]).div(player.resetCurrFactor).floor(), false),
										tier7Resets: player.numResets[6], tier7ResetCurr: displayNum(player.resetCurr[6], false), tier7GlobalMult: displayNum(globalMult[6], false), tier7CurrTracker: displayNum(D(player.resetCurr[5]).div(player.resetCurrFactor).floor(), false),
										tier8Resets: player.numResets[7], tier8ResetCurr: displayNum(player.resetCurr[7], false), tier8GlobalMult: displayNum(globalMult[7], false), tier8CurrTracker: displayNum(D(player.resetCurr[6]).div(player.resetCurrFactor).floor(), false),
										tier9Resets: player.numResets[8], tier9ResetCurr: displayNum(player.resetCurr[8], false), tier9GlobalMult: displayNum(globalMult[8], false), tier9CurrTracker: displayNum(D(player.resetCurr[7]).div(player.resetCurrFactor).floor(), false),
										proofsToNextCurr: displayNum(player.proofsToNextCurr, false), mathematiciansToNextCurr: displayNum(player.mathematiciansToNextCurr, false),
										proofsToNextCurrMax: displayNum(D(10).times(D(10).times(D(10).plus(player.proofsToCurrTracker)).pow(6)), false), mathematiciansToNextCurrMax: displayNum(D(7000).times(D(10).plus(player.mathematiciansToNextCurrTracker).pow(6)), false),
										proofsPerTick: displayNum(player.proofsPerSecond, false), proofCurrPerTick: displayNum(D(player.proofCurrPerTick).round(), false),
										mathematiciansPerPeriod: displayNum(D(player.buildings[9].owned).times(player.mult[1]).times(globalMult[1]).round(), false),
										mathematicianCurrPerTick: displayNum(D(player.mathematicianCurrPerTick).round(), false),
										buildingPeriod: player.buildingInterval});
	$("#prestige").html(newPrestige);
	
	if(typeof updatePrestige.mathThreshold === 'undefined'){ //hysteresis
		updatePrestige.mathThreshold = 2;
	}
	if(typeof updatePrestige.proofThreshold === 'undefined'){
		updatePrestige.proofThreshold = 2;
	}
	
	if(D(player.proofCurrPerTick).gte(updatePrestige.mathThreshold)){
		$("#proofsToCurr").hide();
		$("#proofCurrPerTick").show();
		updatePrestige.mathThreshold = 1;
	} else{
		$("#proofsToCurr").show();
		$("#proofCurrPerTick").hide();
		updatePrestige.mathThreshold = 2;
	}
	
	if(D(player.mathematicianCurrPerTick).gte(updatePrestige.proofThreshold)){
		$("#mathematiciansToCurr").hide();
		$("#mathematicianCurrPerTick").show();
		updatePrestige.proofThreshold = 1;
	} else{
		$("#mathematiciansToCurr").show();
		$("#mathematicianCurrPerTick").hide();
		updatePrestige.proofThreshold = 2;
	}
}

var resetCurrDomOrder = [0,6,12,18, 1,7,13,19, 2,8,14,20, 3,9,15,21, 4,10,16,22, 5,11,17,23, 24,25,26,27];

function updateResetCurrBuyables(){
	var $resetCurrTable = $("#resetCurrTable tr td .button, #resetCurrTable tr td .buttonLit")
    var buttonListProto = jQuery.makeArray($resetCurrTable);
    var buttonList = new Array(buttonListProto.length);
    for(i = 0; i < buttonListProto.length; i++){ //reorder elements to be in data order instead of DOM order
        buttonList[resetCurrDomOrder[i]] = buttonListProto[i];
    }
    
    for(var i = 0; i < buttonList.length; i++){
    	var altIndex = resetCurrDomOrder.indexOf(i);
        if (player.currBuyables[i].owned){
            buttonList[i].innerHTML = "X";
            buttonList[i].className = "button";
            $resetCurrTable.eq(altIndex).tooltipster('content', updateResetCurrBuyables.originalTitles[i] + "<div class='strong'>Owned</div>");
            continue;
        }
        else {
        	buttonList[i].innerHTML = updateResetCurrBuyables.originalHtmlContents[i];
        	$resetCurrTable.eq(altIndex).tooltipster('content', updateResetCurrBuyables.originalTitles[i]);
        }
        if (i % 6 != 0){
            if(!player.currBuyables[i - 1].owned){
                $resetCurrTable.eq(altIndex).tooltipster('content', updateResetCurrBuyables.originalTitles[i] + "<div class='strong'>Not unlocked</div>");
                continue;
            }
            else $resetCurrTable.eq(altIndex).tooltipster('content', updateResetCurrBuyables.originalTitles[i]);
        }
        var afford = true;
        for (var j = 0; j < numTiers - 1; j++){
            if (D(player.resetCurr[j]).lt(player.currBuyables[i].cost[j])){
                afford = false;
                buttonList[i].className = "button";
                break;
            }
        }
        if(!afford) continue;
        buttonList[i].className = "buttonLit";
    }
}

function updateResetCurrBuyablesTitles(){
	updateResetCurrBuyables.originalTitles[0] = "Unlocks tier 5.<br /> Costs " + displayNum(10, false) + " tier 1 reset currency.";
	updateResetCurrBuyables.originalTitles[1] = "Unlocks tier 6.<br /> Costs " + displayNum(50, false) + " tier 2 reset currency.";
	updateResetCurrBuyables.originalTitles[2] = "Unlocks tier 7.<br /> Costs " + displayNum(100, false) + " tier 3 reset currency.";
	updateResetCurrBuyables.originalTitles[3] = "Divides multiplying factor for buying buildings (past 1) by 1.1.<br /> Costs " + displayNum(100, false) + " tier 4 reset currency.";
	updateResetCurrBuyables.originalTitles[4] = "Divides multiplying factor for buying buildings (past 1) by 1.1.<br /> Costs " + displayNum(100, false) + " tier 5 reset currency.";
	updateResetCurrBuyables.originalTitles[5] = "Divides multiplying factor for buying buildings (past 1) by 1.1.<br /> Costs " + displayNum(100, false) + " tier 6 reset currency.";
	updateResetCurrBuyables.originalTitles[6] = "Reduces clicks for new clicker buildings by 5.<br /> Costs " + displayNum(1000, false) + " tier 1 reset currency.";
	updateResetCurrBuyables.originalTitles[7] = "Reduces clicks for new clicker buildings by 5.<br /> Costs " + displayNum(1000, false) + " tier 2 reset currency.";
	updateResetCurrBuyables.originalTitles[8] = "Reduces clicks for new clicker buildings by 4.<br /> Costs " + displayNum(2000, false) + " tier 3 reset currency.";
	updateResetCurrBuyables.originalTitles[9] = "Reduces clicks for new clicker buildings by 3.<br /> Costs " + displayNum(5000, false) + " tier 4 reset currency.";
	updateResetCurrBuyables.originalTitles[10] = "Reduces clicks for new clicker buildings by 2.<br /> Costs " + displayNum(10000, false) + " tier 5 reset currency.";
	updateResetCurrBuyables.originalTitles[11] = "Reduces clicks for new clicker buildings by 2.<br /> Costs " + displayNum(20000, false) + " tier 6 reset currency.";
	updateResetCurrBuyables.originalTitles[12] = "Reduces ticks for new buildings by 1.<br /> Costs " + displayNum(100000, false) + " tier 1 reset currency.";
	updateResetCurrBuyables.originalTitles[13] = "Reduces ticks for new buildings by 1.<br /> Costs " + displayNum(100000, false) + " tier 2 reset currency.";
	updateResetCurrBuyables.originalTitles[14] = "Reduces ticks for new buildings by 1.<br /> Costs " + displayNum(200000, false) + " tier 3 reset currency.";
	updateResetCurrBuyables.originalTitles[15] = "Reduces ticks for new buildings by 1.<br /> Costs " + displayNum(200000, false) + " tier 4 reset currency.";
	updateResetCurrBuyables.originalTitles[16] = "Reduces ticks for new buildings by 1.<br /> Costs " + displayNum(500000, false) + " tier 5 reset currency.";
	updateResetCurrBuyables.originalTitles[17] = "Reduces ticks for new buildings by 1.<br /> Costs " + displayNum(500000, false) + " tier 6 reset currency.";
	updateResetCurrBuyables.originalTitles[18] = "Reduces ticks between autoclicks by 10.<br /> Costs " + displayNum(10000000, false) + " tier 1 reset currency.";
	updateResetCurrBuyables.originalTitles[19] = "Reduces ticks between autoclicks by 10.<br /> Costs " + displayNum(10000000, false) + " tier 2 reset currency.";
	updateResetCurrBuyables.originalTitles[20] = "Reduces ticks between autoclicks by 10.<br /> Costs " + displayNum(20000000, false) + " tier 3 reset currency.";
	updateResetCurrBuyables.originalTitles[21] = "Reduces reset currency conversion factor by 1.<br /> Costs " + displayNum(1000000000, false) + " tier 4 reset currency.";
	updateResetCurrBuyables.originalTitles[22] = "Reduces reset currency conversion factor by 1.<br /> Costs " + displayNum(2000000000, false) + " tier 5 reset currency.";
	updateResetCurrBuyables.originalTitles[23] = "Reduces reset currency conversion factor by 1.<br /> Costs " + displayNum(5000000000, false) + " tier 6 reset currency.";
	updateResetCurrBuyables.originalTitles[24] = "Reduces ticks for new buildings by 1.<br /> Costs " + displayNum("1e31", false) + " tier 7 reset currency.";
	updateResetCurrBuyables.originalTitles[25] = "Reduces ticks between autoclicks by 10.<br /> Costs " + displayNum("5e31", false) + " tier 7 reset currency.";
	updateResetCurrBuyables.originalTitles[26] = "Reduces clicks for new clicker buildings by 1.<br /> Costs " + displayNum("2e32", false) + " tier 7 reset currency.";
	updateResetCurrBuyables.originalTitles[27] = "Divides multiplying factor for buying buildings (past 1) by 1.1.<br /> Costs " + displayNum("5e32", false) + " tier 7 reset currency.";
}

function ifUnlockedTier(tier){
	if(tier == 10){
		// Tier 10 unlocks once both the money and proof milestones have been
		// reached. Checking the lifetime totals as well as the current
		// balances keeps the tier unlocked after you spend the 10th
		// Derivative's cost (exactly these amounts); both totals are wiped
		// by infini-resets like the other unlocks.
		var moneyMilestone = D(player.money).gte("1e41000") || D(player.totalMoneyEarned).gte("1e41000");
		var proofMilestone = D(player.proofs).gte("1e40961") || D(player.totalProofs).gte("1e40961");
		return moneyMilestone && proofMilestone;
	}
	if(tier >= 8) return player.numResets[tier - 3] > 0; // tier 8 unlocks on first tier 6 reset, tier 9 on first tier 7 reset (higher resets need the next tier feeding down)
	return player.currBuyables[tier - 5].owned;
}

function updateUpgrades(){
	$("#upgradesContainer").toggleClass("compactTiles", !!player.compactTiles);
	$("#inventoryUpgrades").toggleClass("compactTiles", !!player.compactTiles);
	var newUpgrades = upgradesTemplate({compactTiles: player.compactTiles, tier1UpgradeCost: displayNum(player.tierUpgradeCosts[0], true), tier1UpgradeOwned: displayNum(player.tierUpgrades[0], false), tier1Mult: displayNum(trunc2(player.mult[0]), false),
										tier2UpgradeCost: displayNum(player.tierUpgradeCosts[1], true), tier2UpgradeOwned: displayNum(player.tierUpgrades[1], false), tier2Mult: displayNum(trunc2(player.mult[1]), false),
										tier3UpgradeCost: displayNum(player.tierUpgradeCosts[2], true), tier3UpgradeOwned: displayNum(player.tierUpgrades[2], false), tier3Mult: displayNum(trunc2(player.mult[2]), false),
										tier4UpgradeCost: displayNum(player.tierUpgradeCosts[3], true), tier4UpgradeOwned: displayNum(player.tierUpgrades[3], false), tier4Mult: displayNum(trunc2(player.mult[3]), false),
										tier5UpgradeCost: displayNum(player.tierUpgradeCosts[4], true), tier5UpgradeOwned: displayNum(player.tierUpgrades[4], false), tier5Mult: displayNum(trunc2(player.mult[4]), false),
										tier6UpgradeCost: displayNum(player.tierUpgradeCosts[5], true), tier6UpgradeOwned: displayNum(player.tierUpgrades[5], false), tier6Mult: displayNum(trunc2(player.mult[5]), false),
										tier7UpgradeCost: displayNum(player.tierUpgradeCosts[6], true), tier7UpgradeOwned: displayNum(player.tierUpgrades[6], false), tier7Mult: displayNum(trunc2(player.mult[6]), false),
										tier8UpgradeCost: displayNum(player.tierUpgradeCosts[7], true), tier8UpgradeOwned: displayNum(player.tierUpgrades[7], false), tier8Mult: displayNum(trunc2(player.mult[7]), false),
										tier9UpgradeCost: displayNum(player.tierUpgradeCosts[8], true), tier9UpgradeOwned: displayNum(player.tierUpgrades[8], false), tier9Mult: displayNum(trunc2(player.mult[8]), false),
										tier10UpgradeCost: displayNum(player.tierUpgradeCosts[9], true), tier10UpgradeOwned: displayNum(player.tierUpgrades[9], false), tier10Mult: displayNum(trunc2(player.mult[9]), false),
										autoclickerCost: displayNum(player.upgradeCosts[0], true), autoclickerOwned: displayNum(player.upgrades[0], false), autoclickInterval: player.autoclickInterval,
										manualClickBoosterCost: displayNum(player.upgradeCosts[1], true), manualClickBoosterOwned: displayNum(player.upgrades[1], false), clickPower: displayNum(player.clickPower, false)});
	
	renderUpgradesInto("#upgrades", newUpgrades);
	renderUpgradesInto("#inventoryUpgrades", newUpgrades);
}

function syncAutoBuyerButton(){
	var cost = (player.numToBuy == "Max") ? player.upgradeCosts[2] : calcTotalPrice(player.upgradeCosts[2], upgradeCostFactor[2], player.numToBuy);
	$("#autoBuyerButton").removeClass("buttonLit").addClass(D(player.money).gte(D(cost)) ? "buttonLit" : "button");
	$("#autoBuyerOwnedTop").html(player.upgrades[2]);
	$("#autoBuyerCostTop").html("Costs: $" + displayNum(player.upgradeCosts[2], true));
}

function renderUpgradesInto(containerSel, newUpgrades){
	$(containerSel).html(newUpgrades);
	
	//hides rows if upgrades aren't unlocked
	if(!ifUnlockedTier(5)) $(containerSel + " #tier5UpgradeRow").css('display', 'none');
	else $(containerSel + " #tier5UpgradeRow").css('display', 'table-row');
	if(!ifUnlockedTier(6)) $(containerSel + " #tier6UpgradeRow").css('display', 'none');
	else $(containerSel + " #tier6UpgradeRow").css('display', 'table-row');
	if(!ifUnlockedTier(7)) $(containerSel + " #tier7UpgradeRow").css('display', 'none');
	else $(containerSel + " #tier7UpgradeRow").css('display', 'table-row');
	if(!ifUnlockedTier(8)) $(containerSel + " #tier8UpgradeRow").css('display', 'none');
	else $(containerSel + " #tier8UpgradeRow").css('display', 'table-row');
	if(!ifUnlockedTier(9)) $(containerSel + " #tier9UpgradeRow").css('display', 'none');
	else $(containerSel + " #tier9UpgradeRow").css('display', 'table-row');
	if(!ifUnlockedTier(10)) $(containerSel + " #tier10UpgradeRow").css('display', 'none');
	else $(containerSel + " #tier10UpgradeRow").css('display', 'table-row');
	
	var buttonList = jQuery.makeArray($(containerSel + " #upgradesTable tr .button"));
	
	if(player.numToBuy == "Max"){
    	for(var i = 0; i < numTiers; i++){
    		if(D(player.money).lt(player.tierUpgradeCosts[i])){
    			buttonList[i].className = "button";
    		}
    		else{
    			buttonList[i].className = "buttonLit";
    		}
    	}
    	for(var i = 0; i < 2; i++){
    		if(D(player.money).lt(player.upgradeCosts[i])){
    			buttonList[i + numTiers].className = "button";
    		}
    		else{
    			buttonList[i + numTiers].className = "buttonLit";
    		}
    	}
    }
    else{
        for(var i = 0; i < numTiers; i++){
            var cost = calcTotalPrice(player.tierUpgradeCosts[i], 1000, player.numToBuy);
            if(D(player.money).lt(cost)){
                buttonList[i].className = "button";
            }
            else{
                buttonList[i].className = "buttonLit";
            }
        }
        for(var i = 0; i < 2; i++){
            var cost = calcTotalPrice(player.upgradeCosts[i], upgradeCostFactor[i], player.numToBuy);
            if(D(player.money).lt(cost)){
                buttonList[i + numTiers].className = "button";
            }
            else{
                buttonList[i + numTiers].className = "buttonLit";
            }
        }
    }
	syncAutoBuyerButton();
}

function updateInfini(){
	var newInfini = infiniTemplate({infiniCurr: displayNum(player.infiniCurr, false)});
	
	$("#infini").html(newInfini);
	
	if(player.infiniResetDone && $("#infiniTab").length == 0){
		var tabs = $( "#tabs" ).tabs();
		var ul = tabs.find( "ul" );
		$( "<li onclick='updateInfini();' id='infiniTab'><a href='#infini'>Infini</a></li>" ).appendTo( ul );
		$( "<div id='infini'></div>" ).appendTo( tabs );
		tabs.tabs( "refresh" );
	} else if(!player.infiniResetDone) {
		$("#infiniTab").remove();
		$("#infini").remove();
		$("#tabs").tabs("refresh");
	}
	
}

function updateAll(){
	applyPastelClass();
    updateMoney();
    updateInventory();
    updateUpgrades();
    updateStats();
    updateAchievements();
    updatePrestige();
    updateResetCurrBuyables();
    updateInfini();
}

//this is a function to click the money button: allows auto button clicking
function moneyButtonClick(amount) {
	var ifUpdate = false;
	addMoney(D(player.moneyPerClick).times(amount));
	player.clickTracker += amount;
	player.totalClicks += amount;
	if(player.clickTracker < 5000 * player.clicksToGain){ //while loop gets executed max 5000 times
    	while(player.clickTracker >= player.clicksToGain){
    		var toAdd = D(player.buildings[8].owned).times(player.mult[1]).times(globalMult[1]).floor()
    		player.clickTracker -= player.clicksToGain;
    		addMoneyPerClick(D(0.1).times(player.mult[0]).times(toAdd).times(globalMult[0]));
    		for(var i = 0; i < numTiers - 1; i++){
    			player.buildings[5*i + 3].owned = D(player.buildings[5*i + 3].owned).plus(D(player.buildings[5*(i+1) + 3].owned).times(player.mult[i+1]).times(globalMult[i+1]).floor());
    		}
    	}
    	ifUpdate = true;
    }
    else{ //removes iterative component for large numbers
        var toAdd = D(player.buildings[8].owned).times(player.mult[1]).times(globalMult[1]).times(Math.floor(amount / player.clicksToGain)).floor();
        player.clickTracker = amount % player.clicksToGain;
        addMoneyPerClick(D(0.1).times(player.mult[0]).times(toAdd).times(globalMult[0]));
        for(var i = 0; i < numTiers - 1; i++){
            player.buildings[5*i + 3].owned = D(player.buildings[5*i + 3].owned).plus(D(player.buildings[5*(i+1) + 3].owned).times(player.mult[i+1]).times(globalMult[i+1]).times(Math.floor(amount / player.clicksToGain)).floor());
        }
        ifUpdate = true;
    }
        
	player.moneyPerAutoclick = D(player.upgrades[0]).times(player.moneyPerClick);
	updateMoney();
	if(ifUpdate) updateInventory();
}

function versionControl(ifImport){
	//resets if the current version is incompatible with the savefile
	if(player.versionNum < 0.22){
		if(ifImport){
			alert("This save is incompatible with the current version.");
			return;
		}
		alert("Your save has been wiped as part of an update. Sorry for the inconvenience.\nWipe goes with: version " + 0.22);
		init();
		localStorage.setItem("playerStored", JSON.stringify(serializePlayer()));
		return;
	}
	if(player.versionNum < 0.3){
		player.clicksToGain = 25;
		player.upgrades[1] = 0;
		player.upgradeCosts[1] = 10000000;
	}
	if(player.versionNum < 0.32){
		var set = false;
		if(player.currBuyables[11].owned){
			player.clicksToGain = 4;
			set = true;
		}
		if(player.currBuyables[10].owned && !set){
			player.clicksToGain = 6;
			set = true;
		}
		if(player.currBuyables[9].owned && !set){
			player.clicksToGain = 8;
			set = true;
		}
		if(player.currBuyables[8].owned && !set){
			player.clicksToGain = 11;
			set = true;
		}
		if(player.currBuyables[7].owned && !set){
			player.clicksToGain = 15;
			set = true;
		}
		if(player.currBuyables[6].owned && !set){
			player.clicksToGain = 20;
			set = true;
		}
		if(!set){
			player.clicksToGain = 25;
		}
	}
	if(player.versionNum < 0.33){
		if(player.upgradeCosts[1] === null || typeof player.upgradeCosts[1] === 'undefined' || isNaN(player.upgradeCosts[1])) player.upgradeCosts[1] = D("1e55");
	}
	if(player.versionNum == 0.34){
		player.proofsToNextCurr = D("10000000000000");
		player.proofsToCurrTracker = D(0);
		player.mathematiciansToNextCurr = D(7000000000);
		player.mathematiciansToNextCurrTracker = D(0);
		player.totalMoneyEarned = D(0);
		player.totalProofs = D(0);
		player.totalClicks = 0;
		player.totalManualClicks = 0;
		player.totalTicks = 0;
	}
	if(player.versionNum < 0.35){
		wrapDecimalFields(player);
	}
	if(player.versionNum < 0.40){
		//tier 10: pad the per-tier arrays/buildings older saves are missing
		var fresh = freshBuildings();
		if(!Array.isArray(player.buildings)) player.buildings = [];
		while(player.buildings.length < fresh.length) player.buildings.push(fresh[player.buildings.length]);
		if(!Array.isArray(player.tierUpgrades)) player.tierUpgrades = [];
		while(player.tierUpgrades.length < numTiers) player.tierUpgrades.push(0);
		if(!Array.isArray(player.tierUpgradeCosts)) player.tierUpgradeCosts = [];
		while(player.tierUpgradeCosts.length < numTiers) player.tierUpgradeCosts.push(D(startPlayer.tierUpgradeCosts[player.tierUpgradeCosts.length]));
		if(!Array.isArray(player.mult)) player.mult = [];
		while(player.mult.length < numTiers) player.mult.push(D(1));
		if(!Array.isArray(player.numResets)) player.numResets = [];
		while(player.numResets.length < numTiers) player.numResets.push(0);
		if(!Array.isArray(player.resetCurr)) player.resetCurr = [];
		while(player.resetCurr.length < numTiers) player.resetCurr.push(D(0));
		if(Array.isArray(player.currBuyables)){
			for(var b = 0; b < player.currBuyables.length; b++){
				if(!Array.isArray(player.currBuyables[b].cost)) player.currBuyables[b].cost = [];
				while(player.currBuyables[b].cost.length < numTiers - 1) player.currBuyables[b].cost.push(0);
			}
		}
		if(!Array.isArray(player.achievements)) player.achievements = [];
		while(player.achievements.length < startPlayer.achievements.length) player.achievements.push(deepObjCopy(startPlayer.achievements[player.achievements.length]));
	}
	if(player.versionNum < versionNum || typeof player.versionNum == 'undefined'){
		player.versionNum = versionNum;
	}
}

//things that run on startup: moneybutton initialization, tabs, initial DOM updates, load save
$(document).ready(function(){
	$("#tabs").tabs();
  
	if(localStorage.getItem("playerStored") != null) load();
	if(typeof enableChart == 'undefined') enableChart = true;
	if(!enableChart) $("#chartStuff").toggle();
	
	versionControl(false);
	
	fixJSON();

	$("#version").html(player.versionNum);

	$("#currentNumToBuy").html(player.numToBuy);
	$("#currentNumToBuy2").html(player.numToBuy);
	$("#minTickLength").html(player.minTickLength);
	
	//stores original titles of buttons
	var $resetCurrTable = $("#resetCurrTable tr td .button, #resetCurrTable tr td .buttonLit");
	var buttonListProto = jQuery.makeArray($resetCurrTable);
    updateResetCurrBuyables.originalHtmlContents = new Array(buttonListProto.length);
    for(var i = 0; i < buttonListProto.length; i++){
    	updateResetCurrBuyables.originalHtmlContents[resetCurrDomOrder[i]] = buttonListProto[i].innerHTML;
    }
    updateResetCurrBuyables.originalTitles = new Array(28);
	updateResetCurrBuyablesTitles();
	
	$("#resetCurrTable tr td .buttonLit, #resetCurrTable tr td .button").tooltipster({theme: 'tooltipster-noir', contentAsHTML: true, delay: 0, speed: 200});

	for(i = 1; i <= numTiers; i++){
		calcMult(i);
	}
	calcGlobalMult();
	
    updateAll();
  
	$("#moneyButton").click(function(){
		moneyButtonClick(player.clickPower);
		player.totalManualClicks += player.clickPower;
	});
});

//function to buy buildings: onclick events

function buyCheapestAll(){
	uiSuppressed = true;
	buyNextUpgrade();
	var sorted = player.buildings.slice().sort(buildingCostCompare);
	for(var i = 0; i < sorted.length; i++){
		buyBuilding(player.buildings.indexOf(sorted[i]));
	}
	uiSuppressed = false;
	updateAll();
}

function buyNextInColumn(col){
	var column = [];
	for(var t = 0; t < numTiers; t++) column.push(player.buildings[t * 5 + col]);
	column.sort(buildingCostCompare);
	for(var i = 0; i < column.length; i++){
		buyBuilding(player.buildings.indexOf(column[i]));
	}
}

function buildingCostCompare(a, b){
	var ka = a.moneyCost.gt(0) ? a.moneyCost : a.proofCost;
	var kb = b.moneyCost.gt(0) ? b.moneyCost : b.proofCost;
	var primary = D(ka).cmp(D(kb));
	if(primary !== 0) return primary;
	return D(a.proofCost).cmp(D(b.proofCost));
}

function buyNextUpgrade(){
	var items = [];
	for(var i = 0; i < numTiers; i++) items.push({tier: true, index: i, cost: player.tierUpgradeCosts[i]});
	for(var j = 0; j < 2; j++) items.push({tier: false, index: j, cost: player.upgradeCosts[j]});
	items.sort(function(a, b){ return D(a.cost).cmp(D(b.cost)); });
	for(var k = 0; k < items.length; k++){
		if(items[k].tier) buyTierUpgrade(items[k].index);
		else buyUpgrade(items[k].index);
	}
}

function buyBuilding(index){
	var numToBuy, moneyCost, proofCost;
	if(player.numToBuy == "Max"){
		var building = player.buildings[index];
		var byMoney = maxAffordable(building.moneyCost, building.factor, player.money);
		var byProofs = maxAffordable(building.proofCost, building.factor, player.proofs, function(n){ return calcTotalPrice(building.proofCost, building.factor, n).round(); });
		var numToBuy = Math.min(byMoney, byProofs);
	}
	else numToBuy = player.numToBuy;
	numToBuy = Math.floor(numToBuy);

	if(!(numToBuy > 0)) return;

	moneyCost = calcTotalPrice(player.buildings[index].moneyCost, player.buildings[index].factor, numToBuy);
	proofCost = calcTotalPrice(player.buildings[index].proofCost, player.buildings[index].factor, numToBuy).round();
	
	if(D(player.money).gte(D(moneyCost)) && D(player.proofs).gte(D(proofCost))){
		
		player.buildings[index].owned = D(player.buildings[index].owned).plus(D(numToBuy));
		player.buildings[index].manual = D(player.buildings[index].manual).plus(D(numToBuy));
			
		addMoney(D(moneyCost).neg());
		player.proofs = D(player.proofs).minus(D(proofCost));
			
		player.buildings[index].moneyCost = D(player.buildings[index].moneyCost).times(D(player.buildings[index].factor).pow(numToBuy));
		player.buildings[index].proofCost = D(player.buildings[index].proofCost).times(D(player.buildings[index].factor).pow(numToBuy)).round();
		
		calcMult(Math.ceil(index/5.0 + 0.1)); //picks the right multiplier based on the index
		switch(index){
			case 0: //deriv1
				addMoneyPerSecond(D(player.deriv1Money).times(player.mult[0]).times(numToBuy).times(globalMult[0]));
				addNetMoneyPerSecond(D(player.deriv1Money).times(player.mult[0]).times(numToBuy).times(globalMult[0]));
				break;
			case 1: //combinatorics
				player.proofsPerSecond = D(player.proofsPerSecond).plus(D(1).times(player.mult[0]).times(numToBuy).times(globalMult[0])).floor();
				addNetMoneyPerSecond(D(player.costPerProof).times(player.mult[0]).times(numToBuy).times(globalMult[0]).neg());
				break;
			case 2: //computer
				addMoneyPerSecond(D(2).times(player.mult[0]).times(numToBuy).times(globalMult[0]));
				addNetMoneyPerSecond(D(2).times(player.mult[0]).times(numToBuy).times(globalMult[0]));
				break;
			case 3: //high schooler
				addMoneyPerClick(D("0.1").times(player.mult[0]).times(numToBuy).times(globalMult[0]));
				break;
			case 4: //mathematician
				player.mathematiciansToNextCurr = D(player.mathematiciansToNextCurr).minus(numToBuy);
			default:
				break;
		}
	}
	if(!uiSuppressed){ updateMoney(); updateInventory(); }
}			
  
//function to buy upgrades: onclick events

function buyTierUpgrade(index){
    var numToBuy, cost;
    if(player.numToBuy == "Max"){
        var numToBuy = maxAffordable(player.tierUpgradeCosts[index], 1000, player.money);
    }
    else numToBuy = player.numToBuy;
    numToBuy = Math.floor(numToBuy);

    if(!(numToBuy > 0)) return;
    
    cost = calcTotalPrice(player.tierUpgradeCosts[index], 1000, numToBuy);
    
	if(D(player.money).gte(D(cost))){
		player.tierUpgrades[index]+= numToBuy;

		addMoney(D(cost).neg());
		player.tierUpgradeCosts[index] = D(player.tierUpgradeCosts[index]).times(D(1000).pow(numToBuy));
		calcMult(index + 1);
		
		if(!uiSuppressed){ updateUpgrades(); updateMoney(); }
	}
}

function buyUpgrade(index) {
	var numToBuy, cost;
	if (player.numToBuy == "Max") {
		var numToBuy = maxAffordable(player.upgradeCosts[index], upgradeCostFactor[index], player.money);
	} else numToBuy = player.numToBuy;
	numToBuy = Math.floor(numToBuy);

	if (!(numToBuy > 0)) return;

	cost = calcTotalPrice(player.upgradeCosts[index], upgradeCostFactor[index], numToBuy);

	if (D(player.money).gte(D(cost))) {
		player.upgrades[index] += numToBuy;

		addMoney(D(cost).neg());
		player.upgradeCosts[index] = D(player.upgradeCosts[index]).times(D(upgradeCostFactor[index]).pow(numToBuy));

		if (index == 1)	player.clickPower += numToBuy;

		if(!uiSuppressed){ updateUpgrades(); updateMoney(); }
	}
}

function buyCurrBuyable(index) {
	//conditions for buyable
	if (player.currBuyables[index].owned) return; //already owned
	if (index % 6 != 0){
		if(!player.currBuyables[index - 1].owned) return; //lower tier one not owned
	}
	for (var i = 0; i < numTiers - 1; i++) if (D(player.resetCurr[i]).lt(player.currBuyables[index].cost[i])) return; //not enough curr

	player.currBuyables[index].owned = true;
	for (var i = 0; i < numTiers - 1; i++) player.resetCurr[i] = D(player.resetCurr[i]).minus(player.currBuyables[index].cost[i]);
	calcGlobalMult();

	switch(index) {
		case 3:
		case 4:
		case 5:	//factor reducers
			for (var i = 0; i < player.buildings.length; i++){
				player.buildings[i].factor = 1 + (player.buildings[i].factor - 1) / 1.1;
			}
			break;
		case 6:	//click improvers
			player.clicksToGain = 20;
			break;
		case 7:
			player.clicksToGain = 15;
			break;
		case 8:
			player.clicksToGain = 11;
			break;
		case 9:
			player.clicksToGain = 8;
			break;
		case 10:
			player.clicksToGain = 6;
			break;
		case 11:
			player.clicksToGain = 4;
			break;
		case 12: //building tick reducers
		case 13:
		case 14:
		case 15:
		case 16:
		case 17:
		case 24:
			player.buildingInterval -= 1;
			break;
		case 18: //autoclick tick reducers
		case 19:
		case 20:
		case 25:
			player.autoclickInterval -= 10;
			break;
		case 21: //reset currency conversion factor
		case 22:
		case 23:
			player.resetCurrFactor -= 1;
			break;
		case 26: //click improver, tier 7 currency
			player.clicksToGain = Math.max(1, player.clicksToGain - 1);
			break;
		case 27: //factor reducer, tier 7 currency
			for (var i = 0; i < player.buildings.length; i++){
				player.buildings[i].factor = 1 + (player.buildings[i].factor - 1) / 1.1;
			}
			break;
		default:
			break;
	}
	
	updatePrestige();
	updateResetCurrBuyables();
}

function tickDelayMs(){
	var delay = D(player.updateInterval).times(player.timeMult).toNumber();
	return isFinite(delay) ? Math.max(0, Math.min(delay, 2147483647)) : 0;
}

var updateTimeout = null;
var MAX_CATCHUP_TICKS_PER_UPDATE = 100;
var MAX_CATCHUP_TIME_MS = 25;

function scheduleUpdate(delay){
	if(updateTimeout !== null) clearTimeout(updateTimeout);
	updateTimeout = setTimeout(function(){
		updateTimeout = null;
		update();
	}, Math.max(0, delay));
}

function msUntilNextUpdate(){
	if(typeof update.before == 'undefined') return tickDelayMs();
	var elapsedTime = Math.max(0, new Date().getTime() - update.before);
	return Math.max(0, tickDelayMs() - update.intervalTracker - elapsedTime);
}

function resumeUpdate(){
	// Browsers may discard timers while asleep or holding a page in the back/forward cache.
	scheduleUpdate(msUntilNextUpdate());
}

var update = function(){
	// update.count makes stuff happen every 3 ticks
	if(typeof update.count == 'undefined'){
		update.count = 0;
	}
	// update.count2 makes stuff happen every minute
	if(typeof update.count2 == 'undefined'){
		update.count2 = 0;
	}
	// Track real elapsed time so throttled timers and system sleep do not lose ticks.
	if(typeof update.intervalTracker == 'undefined'){
		update.intervalTracker = 0;
	}
	if(typeof update.before == 'undefined'){
		update.before = new Date().getTime();
	}
	
	var now = new Date().getTime();
	var elapsedTime = Math.max(0, now - update.before);
	update.before = now;
	update.intervalTracker += elapsedTime;
	var catchupStart = now;
	var ticksThisUpdate = 0;
	
	do{
		//adds money
		addMoney(D(player.buildings[0].owned).times(player.deriv1Money).times(player.mult[0]).times(globalMult[0]).times(player.timeMult));
		addMoney(D(player.buildings[2].owned).times(2).times(player.mult[0]).times(globalMult[0]).times(player.timeMult));

		//checks if enough money to add full amount of proofs: if so, adds proofs, otherwise, adds as many proofs as possible
		if(D(player.money).gte(D(player.buildings[1].owned).times(player.costPerProof).times(player.mult[0]).times(globalMult[0]).times(player.timeMult))){
			addProofs(D(player.buildings[1].owned).times(player.mult[0]).times(globalMult[0]).times(player.timeMult));
		}
		else addProofs(D(player.money).div(player.costPerProof).floor());

		if(update.count >= player.buildingInterval){
			player.mathematicianCurrPerTick = D(0);
		}
		player.proofCurrPerTick = D(0);
		//does stuff every buildingInterval ticks
		if(update.count >= player.buildingInterval){
			inventoryAdder(Math.floor(update.count / player.buildingInterval));
			update.count = update.count % player.buildingInterval;
		}
	
		//does stuff every autoclickInterval ticks
		if(update.count2 >= player.autoclickInterval){
			moneyButtonClick(player.upgrades[0] * Math.floor(update.count2 / player.autoclickInterval));
			if(player.upgrades[2] > 0){
				var autoSweeps = Math.min(player.upgrades[2], 10);
				for(var s = 0; s < autoSweeps; s++) buyCheapestAll();
			}
			update.count2 = update.count2 % player.autoclickInterval;
		}
		
		//checks if enough proofs/mathematicians for reset currency: if so, adds reset currency
		if(!isFiniteDecimal(D(player.proofsToNextCurr))) player.proofsToNextCurr = D(0);
		if(D(player.proofsToNextCurr).gt(D(-10000).times(D(10).times(D(10).plus(player.proofsToCurrTracker)).pow(6)))){
			while(D(player.proofsToNextCurr).lt(0)){
				player.resetCurrTracker = D(player.resetCurrTracker).plus(1);
				player.proofCurrPerTick = D(player.proofCurrPerTick).plus(D(1).div(player.timeMult));
				player.proofsToCurrTracker = D(player.proofsToCurrTracker).plus(1);
				player.proofsToNextCurr = D(player.proofsToNextCurr).plus(D(10).times(D(10).times(D(10).plus(player.proofsToCurrTracker)).pow(6)));
			}
		}
		else{
			var proofTracker = player.proofsToCurrTracker;
			var proofInside = D(player.proofsToNextCurr).neg().div(D(10000000).div(7)).plus(D(10).plus(proofTracker).pow(7));
			var proofCurrToGain = proofInside.pow(D(1).div(7)).ceil().minus(10).minus(proofTracker);
			if(proofCurrToGain.lte(0)){
				var proofStepCost = D(10000000).times(D(10).plus(proofTracker).pow(6));
				var proofRatioGain = D(player.proofsToNextCurr).neg().div(proofStepCost).floor();
				if(proofRatioGain.gt(0)){
					player.proofsToNextCurr = D(player.proofsToNextCurr).plus(proofRatioGain.times(proofStepCost));
					player.resetCurrTracker = D(player.resetCurrTracker).plus(proofRatioGain);
					player.proofCurrPerTick = D(player.proofCurrPerTick).plus(proofRatioGain.div(player.timeMult));
					player.proofsToCurrTracker = D(player.proofsToCurrTracker).plus(proofRatioGain);
				}
			}
			else{
				player.proofsToNextCurr = D(player.proofsToNextCurr).plus(D(10000000).div(7).times(D(10).plus(proofCurrToGain).plus(proofTracker).pow(7).minus(D(9).plus(proofTracker).pow(7))));
				player.resetCurrTracker = D(player.resetCurrTracker).plus(proofCurrToGain);
				player.proofCurrPerTick = D(player.proofCurrPerTick).plus(proofCurrToGain.div(player.timeMult));
				player.proofsToCurrTracker = D(player.proofsToCurrTracker).plus(proofCurrToGain);
			}
		}

		if(!isFiniteDecimal(D(player.mathematiciansToNextCurr))) player.mathematiciansToNextCurr = D(0);
		if(D(player.mathematiciansToNextCurr).gt(D(-7000000).times(D(10).plus(player.mathematiciansToNextCurrTracker).pow(6)))){
			while(D(player.mathematiciansToNextCurr).lt(0)){
				player.resetCurrTracker = D(player.resetCurrTracker).plus(1);
				player.mathematicianCurrPerTick = D(player.mathematicianCurrPerTick).plus(D(1).div(player.timeMult));
				player.mathematiciansToNextCurrTracker = D(player.mathematiciansToNextCurrTracker).plus(1);
				player.mathematiciansToNextCurr = D(player.mathematiciansToNextCurr).plus(D(7000).times(D(10).plus(player.mathematiciansToNextCurrTracker).pow(6)));
			}
		}
		else{
			var mathTracker = player.mathematiciansToNextCurrTracker;
			var mathInside = D(player.mathematiciansToNextCurr).neg().div(1000).plus(D(10).plus(mathTracker).pow(7));
			var mathCurrToGain = mathInside.pow(D(1).div(7)).ceil().minus(10).minus(mathTracker);
			if(mathCurrToGain.lte(0)){
				var mathStepCost = D(7000).times(D(10).plus(mathTracker).pow(6));
				var mathRatioGain = D(player.mathematiciansToNextCurr).neg().div(mathStepCost).floor();
				if(mathRatioGain.gt(0)){
					player.mathematiciansToNextCurr = D(player.mathematiciansToNextCurr).plus(mathRatioGain.times(mathStepCost));
					player.resetCurrTracker = D(player.resetCurrTracker).plus(mathRatioGain);
					player.mathematiciansToNextCurrTracker = D(player.mathematiciansToNextCurrTracker).plus(mathRatioGain);
					player.mathematicianCurrPerTick = D(player.mathematicianCurrPerTick).plus(mathRatioGain.div(player.timeMult));
				}
			}
			else{
				player.mathematiciansToNextCurr = D(player.mathematiciansToNextCurr).plus(D(1000).times(D(10).plus(mathCurrToGain).plus(mathTracker).pow(7).minus(D(9).plus(mathTracker).pow(7))));
				player.resetCurrTracker = D(player.resetCurrTracker).plus(mathCurrToGain);
				player.mathematiciansToNextCurrTracker = D(player.mathematiciansToNextCurrTracker).plus(mathCurrToGain);
				player.mathematicianCurrPerTick = D(player.mathematicianCurrPerTick).plus(mathCurrToGain.div(player.timeMult));
			}
		}
		
		//recalculates money/proofs per tick
		player.moneyPerClick = D(player.buildings[3].owned).times(player.mult[0]).times(0.1).plus(1).times(globalMult[0]);
		player.moneyPerSecond = D(player.buildings[0].owned).times(player.deriv1Money).times(player.mult[0]).plus(D(player.buildings[2].owned).times(2).times(player.mult[0])).times(globalMult[0]);
		player.proofsPerSecond = D(player.buildings[1].owned).times(player.mult[0]).times(globalMult[0]).floor();
		player.netMoneyPerSecond = D(player.moneyPerSecond).minus(D(player.proofsPerSecond).times(player.costPerProof));
		player.moneyPerAutoclick = D(player.upgrades[0]).times(player.moneyPerClick);
		
		update.count += D(player.timeMult).toNumber();
		update.count2 += D(player.timeMult).toNumber();
		player.totalTicks += D(player.timeMult).toNumber();
		
		player.updateInterval = D(1000).times(D("0.98").pow(D(player.buildings[4].owned).times(player.mult[0]).times(globalMult[0]).plus(1).log10() * Math.LN10)).max(D("1e-6"));
		
		update.intervalTracker = Math.max(0, update.intervalTracker - tickDelayMs());
		ticksThisUpdate++;
		
	// Never simulate a long sleep in one synchronous turn; remaining ticks carry over.
	}while(update.intervalTracker >= tickDelayMs() &&
		ticksThisUpdate < MAX_CATCHUP_TICKS_PER_UPDATE &&
		new Date().getTime() - catchupStart < MAX_CATCHUP_TIME_MS);
	
	autoPrestigeCheck();
	
	//checks active tab, updates appropriate things
	var activeTab = $("#tabs").tabs("option", "active");
	switch(activeTab){
		case 0:
			updateInventory();
			updateUpgrades();
			syncMainResetGain();
			break;
			
		case 1:
			updateUpgrades();
			break;
		
		case 2:
			updatePrestige();
			break;
		
		case 4:
			updateStats();
			updateAchievements();
			break;
	}
	updateMoney();
	
	while(D(player.updateInterval).times(player.timeMult).lt(player.minTickLength)) player.timeMult = D(player.timeMult).times(1000).div(player.minTickLength); //sets up time multiplier if game's ticking too fast
	
	scheduleUpdate(msUntilNextUpdate());
}
//stuff that happens each tick
scheduleUpdate(tickDelayMs());

window.addEventListener("focus", resumeUpdate);
window.addEventListener("pageshow", function(event){
	if(event.persisted) resumeUpdate();
});
document.addEventListener("visibilitychange", function(){
	if(!document.hidden) resumeUpdate();
});

setInterval(save, 60000);

//stuff that happens every ten ticks (i.e. inventory additions)
function inventoryAdder(amount){
    if(amount < 250){
        while(amount > 0){
        	player.mathematiciansToNextCurr = D(player.mathematiciansToNextCurr).minus(D(player.buildings[9].owned).times(player.mult[1]).times(globalMult[1]).floor());
        	
        	for(var i = 0; i < player.buildings.length - 5; i++){
        		switch(i % 5){
        			case 0:
        			case 1:
        			case 4:
        				player.buildings[i].owned = D(player.buildings[i].owned).plus(D(player.buildings[i+5].owned).times(player.mult[Math.floor(i/5) + 1]).times(globalMult[Math.floor(i/5) + 1]).floor());
        				break;
        			case 2:
        				player.buildings[i].owned = D(player.buildings[i].owned).plus(D(3).times(player.buildings[i+5].owned).times(player.mult[Math.floor(i/5) + 1]).times(globalMult[Math.floor(i/5) + 1]).floor());
        				break;
        			default:
        				break;
        		}
        	}
        	amount--;
        }
    }
    else{
        player.mathematiciansToNextCurr = D(player.mathematiciansToNextCurr).minus(D(player.buildings[9].owned).times(player.mult[1]).times(globalMult[1]).times(amount).floor());
        
        for(var i = 0; i < player.buildings.length - 5; i++){
            switch(i % 5){
                case 0:
                case 1:
                case 4:
                    player.buildings[i].owned = D(player.buildings[i].owned).plus(D(player.buildings[i+5].owned).times(player.mult[Math.floor(i/5) + 1]).times(globalMult[Math.floor(i/5) + 1]).floor().times(amount));
                    break;
                case 2:
                    player.buildings[i].owned = D(player.buildings[i].owned).plus(D(3).times(player.buildings[i+5].owned).times(player.mult[Math.floor(i/5) + 1]).times(globalMult[Math.floor(i/5) + 1]).floor().times(amount));
                    break;
                default:
                    break;
                    
            }
        }
    }
}
