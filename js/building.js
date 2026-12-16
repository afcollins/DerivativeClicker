function Building(factor, moneyCost, proofCost){
	this.owned = new Decimal(0);
	this.manual = new Decimal(0);
	this.factor = factor;
	this.moneyCost = new Decimal(moneyCost);
	this.proofCost = new Decimal(proofCost);
}

function freshBuildings(){
	return BUILDING_DEFS.map(function(d){ return new Building(d.factor, d.moneyCost, d.proofCost); });
}

Building.prototype.add = function(num){
	this.owned = new Decimal(this.owned).plus(num);
}

function CurrBuyable(cost, text){
	this.owned = false;
	this.cost = cost; //cost is an array of length 6
}

CurrBuyable.prototype.buy = function(){
	this.owned = true;
}

function Achievement(name, text, condition){
	this.achieved = false;
	this.name = name;
	this.text = text;
	this.condition = new Function("return " + condition + ";");
	this.time = undefined;
}