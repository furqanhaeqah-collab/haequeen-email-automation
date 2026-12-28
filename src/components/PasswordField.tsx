'use client';import {useState} from 'react';
export default function PasswordField({label='Password',value,onChange,placeholder='Password',autoComplete}:{label?:string,value?:string,onChange:(v:string)=>void,placeholder?:string,autoComplete?:string}){
 const [show,setShow]=useState(false);
 return <label className='block' style={{fontFamily:'Arial'}}>{label}
  <span className='relative block mt-1'>
   <input className='input pr-12' placeholder={placeholder} type={show?'text':'password'} value={value||''} autoComplete={autoComplete} onChange={e=>onChange(e.target.value)}/>
   <button type='button' onClick={()=>setShow(!show)} aria-label={show?'Hide password':'Show password'} aria-pressed={show} title={show?'Hide password':'Show password'}
    className='absolute right-2 top-1/2 -translate-y-1/2 text-xl leading-none px-1' style={{background:'transparent',border:'none',cursor:'pointer'}}>{show?'🙈':'👁️'}</button>
  </span></label>;}
