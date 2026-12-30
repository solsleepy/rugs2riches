"use client";

import Image from "next/image";
import "./HeroProductCarousel.css";
import Link from "next/link";
import {useEffect,useRef,useState,type FocusEvent,type TouchEvent} from "react";
import type {HeroProduct} from "@/lib/hero-products";

const INTERVAL_MS=7000;
const formatIndex=(n:number)=>String(n).padStart(2,"0");

export function HeroProductCarousel({slides,ranked}:{slides:HeroProduct[];ranked:boolean}) {
  const [index,setIndex]=useState(0);
  const [paused,setPaused]=useState(false);
  const [hovered,setHovered]=useState(false);
  const [focused,setFocused]=useState(false);
  const [hidden,setHidden]=useState(false);
  const [touching,setTouching]=useState(false);
  const [reducedMotion,setReducedMotion]=useState(false);
  const touch=useRef<{x:number;y:number}|null>(null);
  const suppressClick=useRef(0);
  const total=slides.length;
  const current=total?index%total:0;
  const slide=slides[current];
  const rotating=total>1&&!paused&&!hovered&&!focused&&!hidden&&!touching&&!reducedMotion;

  useEffect(()=>{
    const media=window.matchMedia("(prefers-reduced-motion: reduce)");
    const motion=()=>setReducedMotion(media.matches);
    const visibility=()=>setHidden(document.hidden);
    motion();visibility();
    media.addEventListener("change",motion);
    document.addEventListener("visibilitychange",visibility);
    return ()=>{media.removeEventListener("change",motion);document.removeEventListener("visibilitychange",visibility);};
  },[]);

  useEffect(()=>{
    if(!rotating)return;
    const timer=window.setTimeout(()=>setIndex(i=>(i+1)%total),INTERVAL_MS);
    return ()=>window.clearTimeout(timer);
  },[current,rotating,total]);

  function step(delta:number) { if(total>1)setIndex(i=>(i+delta+total)%total); }
  function startSwipe(e:TouchEvent) {
    const t=e.touches[0];
    if(t&&e.touches.length===1){touch.current={x:t.clientX,y:t.clientY};setTouching(true);}
  }
  function endSwipe(e:TouchEvent) {
    const start=touch.current;touch.current=null;setTouching(false);
    const end=e.changedTouches[0];
    if(!start||!end)return;
    const dx=end.clientX-start.x,dy=end.clientY-start.y;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3){suppressClick.current=Date.now()+600;step(dx<0?1:-1);}
  }
  function leaveFocus(e:FocusEvent<HTMLElement>) {
    if(!e.currentTarget.contains(e.relatedTarget))setFocused(false);
  }

  return (
    <div className="hero-art hero-carousel" role="region" data-ranking={ranked?"shopify-best-selling":"featured"} aria-roledescription="carousel" aria-label="Featured products"
      onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)}
      onFocusCapture={()=>setFocused(true)} onBlurCapture={leaveFocus}
      onKeyDown={e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();step(e.key==="ArrowLeft"?-1:1);}}}>
      <div className="art-index"><span>R2R / OBJECT {formatIndex(current+1)}</span><span>FEATURED COLLECTION</span></div>
      <div className="hero-product-frame" onTouchStart={startSwipe} onTouchEnd={endSwipe}
        onTouchCancel={()=>{touch.current=null;setTouching(false);}}
        onClickCapture={e=>{if(Date.now()<suppressClick.current){e.preventDefault();e.stopPropagation();suppressClick.current=0;}}}>
        <div className="frame-corner frame-corner-tl" aria-hidden="true"/>
        <div className="frame-corner frame-corner-br" aria-hidden="true"/>
        <div className="hero-stamp" aria-hidden="true">RUGS<br/><span>TO</span><br/>RICHES</div>
        {slide&&<Link href={`/product/${slide.id}`} className="hero-carousel-product" aria-label={`View ${slide.name}`}>
          {slides.map((p,i)=><Image key={p.id} src={p.image} alt={i===current?p.name:""} aria-hidden={i!==current}
            fill priority={i===0} loading={i===0?undefined:"eager"} draggable={false}
            sizes="(max-width: 800px) 90vw, 45vw"
            className={`hero-product-image hero-carousel-image ${i===current?"is-active":""}`}/>)}
          <div className="hero-product-label"><span>{slide.name.toUpperCase()}</span><strong>VIEW ↗</strong></div>
        </Link>}
        {!slide&&<div className="hero-product-label"><span>R2R</span></div>}
        {total>1&&<>
          <button type="button" className="hero-carousel-arrow is-prev" aria-label="Previous product" onClick={()=>step(-1)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>
          </button>
          <button type="button" className="hero-carousel-arrow is-next" aria-label="Next product" onClick={()=>step(1)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
          </button>
        </>}
      </div>
      <div className="art-caption hero-carousel-caption">
        <span className="hero-carousel-count" aria-live={rotating?"off":"polite"}>{total?`${formatIndex(current+1)} / ${formatIndex(total)}`:"R2R"}</span>
        {total>1&&<div className="hero-carousel-dots" aria-label="Choose featured product">
          {slides.map((p,i)=><button key={p.id} type="button" aria-label={`Show ${p.name}`} aria-current={i===current?"true":undefined}
            className={i===current?"is-active":""} onClick={()=>setIndex(i)}><span/></button>)}
        </div>}
        {total>1&&<button type="button" className="hero-carousel-pause" aria-label={paused||reducedMotion?"Play slideshow":"Pause slideshow"}
          onClick={()=>{if(reducedMotion)setReducedMotion(false);setPaused(!paused&&!reducedMotion);}}>
          {paused||reducedMotion?<svg width="13" height="13" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="m5 3 11 7-11 7Z"/></svg>:
          <svg width="13" height="13" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5 3h3v14H5zm7 0h3v14h-3z"/></svg>}
        </button>}
      </div>
    </div>
  );
}
