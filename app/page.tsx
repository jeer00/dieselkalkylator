"use client";

import React, { useState, useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Leaf } from 'lucide-react';

const M_MODEL = {
  label: "M-Modellen (Nu/2026)",
  energyTax: 1.15,
  carbonTax: 2.81,
  reduction: 0.06,
  color: "#005ea8",
};

const S_MODEL = {
  label: "S-Modellen (2022-nivå)",
  energyTax: 2.52,
  carbonTax: 2.30,
  reduction: 0.305,
  color: "#e8112d",
};

export default function UltimateComparisonApp() {
  const [brent, setBrent] = useState(71);
  const [usdSek, setUsdSek] = useState(9.20);
  const [activeView, setActiveView] = useState<'M' | 'S'>('M');

  const RAFF_MARGIN = 5.65;
  const BIO_MULTIPLIER = 2.1;

  const calculateDetailed = (brentPrice: number, model: typeof M_MODEL, rate: number) => {
    const rawFossil = (brentPrice * rate) / 159 + RAFF_MARGIN;
    const bioPrice = rawFossil * BIO_MULTIPLIER;
    
    // Dela upp kostnaden för att visa reduktionseffekten separat
    const fossilPart = rawFossil * (1 - model.reduction);
    const bioPart = bioPrice * model.reduction;
    const reductionCostAdded = bioPart - (rawFossil * model.reduction); // Merkostnaden för bio
    
    const productBase = fossilPart + bioPart;
    const vatOnProduct = productBase * 0.25;
    const fixedTaxBase = model.energyTax + model.carbonTax;
    const vatOnTax = fixedTaxBase * 0.25;
    
    const totalPrice = productBase + fixedTaxBase + vatOnProduct + vatOnTax;
    const totalTax = fixedTaxBase + vatOnTax + vatOnProduct;

    return {
      totalPrice,
      fossilBase: rawFossil, // Priset om det vore 0% reduktion
      reductionCostAdded, // Vad inblandningen kostar extra
      vatOnProduct,
      fixedTaxes: fixedTaxBase + vatOnTax, 
      totalTax,
      taxPercent: (totalTax / totalPrice) * 100
    };
  };

  const results = useMemo(() => ({
    M: calculateDetailed(brent, M_MODEL, usdSek),
    S: calculateDetailed(brent, S_MODEL, usdSek)
  }), [brent, usdSek]);

  const active = activeView === 'M' ? results.M : results.S;
  const diff = Math.abs(results.S.totalPrice - results.M.totalPrice);

  const pieData = [
    { name: 'Fossil Diesel (Bas)', value: active.fossilBase, color: '#64748b' },
    { name: 'Reduktionseffekt (Bio-tillägg)', value: active.reductionCostAdded, color: '#22c55e' },
    { name: 'Fasta skatter (inkl. moms)', value: active.fixedTaxes, color: '#6366f1' },
    { name: 'Moms på dieseln', value: active.vatOnProduct, color: '#a855f7' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 text-slate-900 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        
        {/* Toggle & Inputs */}
        <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex bg-slate-100 p-1 rounded-2xl w-full md:w-auto">
            <button 
              onClick={() => setActiveView('M')}
              className={`flex-1 md:flex-none px-8 py-3 rounded-xl font-bold transition-all ${activeView === 'M' ? 'bg-white shadow-md text-blue-600' : 'text-slate-500'}`}
            >
              M-Politik (6%)
            </button>
            <button 
              onClick={() => setActiveView('S')}
              className={`flex-1 md:flex-none px-8 py-3 rounded-xl font-bold transition-all ${activeView === 'S' ? 'bg-white shadow-md text-red-600' : 'text-slate-500'}`}
            >
              S-Politik (30.5%)
            </button>
          </div>
          
          <div className="flex gap-8 items-center">
            <div className="text-center">
              <p className="text-[10px] font-black text-slate-400 uppercase">Brent USD</p>
              <input type="number" value={brent} onChange={(e) => setBrent(Number(e.target.value))} className="w-12 font-black text-blue-600 bg-transparent outline-none" />
            </div>
            <div className="text-center">
              <p className="text-[10px] font-black text-slate-400 uppercase">USD/SEK</p>
              <input type="number" step="0.1" value={usdSek} onChange={(e) => setUsdSek(Number(e.target.value))} className="w-12 font-black text-emerald-600 bg-transparent outline-none" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Prisdisplay */}
          <div className={`lg:col-span-2 p-12 rounded-[3.5rem] text-white relative overflow-hidden shadow-2xl transition-colors duration-500 ${activeView === 'M' ? 'bg-blue-600' : 'bg-red-600'}`}>
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-2">
                <Leaf size={18} className="text-emerald-300" />
                <p className="font-bold uppercase tracking-widest text-sm opacity-80">Dieselpris inkl. reduktion</p>
              </div>
              <div className="flex items-baseline">
                <span className="text-[10rem] leading-none font-black tabular-nums tracking-tighter">{active.totalPrice.toFixed(2).split('.')[0]}</span>
                <span className="text-5xl font-black opacity-40">,{active.totalPrice.toFixed(2).split('.')[1]}</span>
                <span className="text-3xl font-bold ml-4">kr/l</span>
              </div>
            </div>
          </div>

          {/* Pajdiagram med Reduktion */}
          <div className="bg-white p-8 rounded-[3.5rem] border border-slate-100 flex flex-col items-center justify-center shadow-sm">
            <h3 className="text-xs font-black text-slate-400 uppercase mb-4 tracking-widest text-center italic">Varje tårtbit i kronor</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} innerRadius={65} outerRadius={90} paddingAngle={5} dataKey="value">
                    {pieData.map((entry, index) => <Cell key={index} fill={entry.color} stroke="none" />)}
                  </Pie>
                  <Tooltip contentStyle={{borderRadius: '20px', border: 'none'}} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-full space-y-2 mt-4">
               {pieData.map(d => (
                 <div key={d.name} className="flex justify-between text-[11px] font-bold">
                   <span className="text-slate-500">{d.name}:</span>
                   <span>{d.value.toFixed(2)} kr</span>
                 </div>
               ))}
            </div>
          </div>
        </div>

        {/* Info-box Reduktion */}
        <div className="bg-emerald-900 text-emerald-50 p-8 rounded-[3rem] shadow-xl relative overflow-hidden">
          <div className="relative z-10 flex flex-col md:flex-row gap-8 items-center">
            <div className="p-4 bg-emerald-800 rounded-3xl">
              <Leaf size={40} className="text-emerald-400" />
            </div>
            <div>
              <h3 className="text-xl font-black uppercase mb-2">Reduktionseffekten: <span className="text-emerald-400">{active.reductionCostAdded.toFixed(2)} kr/l</span></h3>
              <p className="text-sm opacity-80 leading-relaxed max-w-2xl">
                Detta är merkostnaden för att blanda in biobränsle (HVO) jämfört med att köra på 100% fossil diesel. 
                I {activeView === 'M' ? 'M-modellen' : 'S-modellen'} utgör bio-tillägget en {((active.reductionCostAdded / active.totalPrice) * 100).toFixed(1)}% del av det totala priset vid pump.
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}