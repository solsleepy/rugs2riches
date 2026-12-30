"use client";

type ModelOption = {value:string;label:string;available:boolean};

export default function ModelSelect({value,onChange,options}:{
  value:string|null;
  onChange:(value:string)=>void;
  options:ModelOption[];
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-sm text-zinc-300">iPhone model</span>
      <select data-size-option aria-label="iPhone model" value={value??""}
        onChange={e=>onChange(e.target.value)}
        className="w-full min-w-0 cursor-pointer rounded border border-white/25 bg-zinc-900 px-3 py-3 text-sm text-zinc-100 focus:border-green-400 focus:outline-none disabled:opacity-60"
        style={{colorScheme:"dark"}}>
        <option value="" disabled>Choose iPhone model</option>
        {options.map(o=><option key={o.value} value={o.value} disabled={!o.available}>{o.label}{o.available?"":" (sold out)"}</option>)}
      </select>
    </label>
  );
}
