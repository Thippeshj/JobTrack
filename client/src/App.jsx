import React,{useEffect,useRef,useState} from 'react';
import {api} from './api';

const statuses=['Applied','Shortlisted','Interview','Offered','Rejected','Withdrawn'];
const localToday=()=>{
  const now=new Date();
  const year=now.getFullYear();
  const month=String(now.getMonth()+1).padStart(2,'0');
  const day=String(now.getDate()).padStart(2,'0');
  return `${year}-${month}-${day}`;
};
const blank=()=>({company:'',position:'',location:'',jobType:'Internship',status:'Applied',appliedDate:localToday(),interviewDate:'',followUpDate:'',jobUrl:'',notes:''});
const date=v=>v?v.slice(0,10):'';

function Auth({onLogin}){
  const [register,setRegister]=useState(false),[form,setForm]=useState({name:'',email:'',password:''}),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  async function submit(e){
    e.preventDefault();
    setBusy(true);
    setError('');
    try{
      onLogin(await api('/auth/'+(register?'register':'login'),{method:'POST',body:form}));
    }catch(e){
      setError(e.message);
    }finally{
      setBusy(false);
    }
  }
  return <main className="auth">
    <section className="intro" aria-labelledby="auth-heading">
      <span className="brand">◈ JobTrack</span>
      <h1 id="auth-heading">Your next chapter starts here.</h1>
      <p>Organize opportunities, prepare for interviews and keep your career moving forward.</p>
    </section>
    <form className="panel authform" onSubmit={submit}>
      <h2>{register?'Create account':'Welcome back'}</h2>
      <p className="muted">Your personal career workspace</p>
      {(register?['name','email','password']:['email','password']).map(k=>
        <label key={k}>{k.replace(/^./,c=>c.toUpperCase())}
          <input
            required
            type={k==='email'?'email':k==='password'?'password':'text'}
            autoComplete={k==='email'?'email':k==='password'?register?'new-password':'current-password':'name'}
            minLength={k==='password'?8:undefined}
            maxLength={k==='name'?100:k==='email'?254:k==='password'?72:undefined}
            value={form[k]}
            onChange={e=>setForm({...form,[k]:e.target.value})}
          />
        </label>
      )}
      {error&&<p role="alert" className="error">{error}</p>}
      <button type="submit" disabled={busy}>{busy?'Please wait…':register?'Register':'Sign in'}</button>
      <button type="button" className="link" onClick={()=>{setRegister(!register);setError('')}}>
        {register?'Already registered? Sign in':'New here? Create account'}
      </button>
    </form>
  </main>;
}

function Editor({item,onClose,onSave}){
  const [form,setForm]=useState(()=>({...blank(),...Object.fromEntries(Object.keys(blank()).filter(k=>item?.[k]!=null).map(k=>[k,k.endsWith('Date')?date(item[k]):item[k]]))}));
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const dialogRef=useRef(null);
  const companyRef=useRef(null);

  useEffect(()=>{
    const opener=document.activeElement;
    companyRef.current?.focus();
    function onKeyDown(e){
      if(e.key==='Escape'){
        e.preventDefault();
        onClose();
        return;
      }
      if(e.key==='Tab'){
        const focusable=[...dialogRef.current?.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])')||[]];
        if(!focusable.length)return;
        const first=focusable[0],last=focusable[focusable.length-1];
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
        if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
      }
    }
    document.addEventListener('keydown',onKeyDown);
    return ()=>{
      document.removeEventListener('keydown',onKeyDown);
      if(opener instanceof HTMLElement)opener.focus();
    };
  },[onClose]);

  async function submit(e){
    e.preventDefault();
    const company=form.company.trim();
    const position=form.position.trim();
    if(!company||!position){
      setError('Company and position are required.');
      return;
    }
    if(form.interviewDate&&form.interviewDate<form.appliedDate){
      setError('Interview date cannot be before the applied date.');
      return;
    }
    if(form.followUpDate&&form.followUpDate<form.appliedDate){
      setError('Follow-up date cannot be before the applied date.');
      return;
    }
    setBusy(true);
    setError('');
    try{
      await onSave({...form,company,position,interviewDate:form.interviewDate||null,followUpDate:form.followUpDate||null});
    }catch(e){
      setError(e.message);
    }finally{
      setBusy(false);
    }
  }
  return <div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>
    <form ref={dialogRef} className="panel editor" role="dialog" aria-modal="true" aria-labelledby="editor-title" onSubmit={submit}>
      <div className="heading">
        <h2 id="editor-title">{item?'Edit':'New'} application</h2>
        <button type="button" className="secondary" onClick={onClose}>Close</button>
      </div>
      <div className="fields">
        {Object.keys(form).map(k=>
          <label key={k} className={k==='notes'?'wide':''}>{k.replace(/([A-Z])/g,' $1')}
            {k==='notes'
              ?<textarea maxLength={3000} value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})}/>
              :['status','jobType'].includes(k)
                ?<select value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})}>{(k==='status'?statuses:['Internship','Full-time','Part-time','Contract']).map(s=><option key={s}>{s}</option>)}</select>
                :<input
                    ref={k==='company'?companyRef:undefined}
                    required={['company','position','appliedDate'].includes(k)}
                    type={k.endsWith('Date')?'date':k==='jobUrl'?'url':'text'}
                    maxLength={['company','position','location'].includes(k)?120:k==='jobUrl'?1000:undefined}
                    value={form[k]}
                    onChange={e=>setForm({...form,[k]:e.target.value})}
                  />}
          </label>
        )}
      </div>
      {error&&<p role="alert" className="error">{error}</p>}
      <button type="submit" disabled={busy}>{busy?'Saving…':'Save application'}</button>
    </form>
  </div>;
}

export default function App(){
  const [session,setSession]=useState(()=>{try{return JSON.parse(sessionStorage.getItem('jobtrack'))}catch{return null}});
  const [rows,setRows]=useState([]);
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState('All');
  const [editor,setEditor]=useState(null);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(false);
  function login(s){sessionStorage.setItem('jobtrack',JSON.stringify(s));setSession(s)}
  function logout(){sessionStorage.removeItem('jobtrack');setSession(null);setRows([]);setEditor(null);setError('')}
  async function request(path,options={}){try{return await api(path,{...options,token:session.token})}catch(e){if(e.status===401)logout();throw e}}
  async function load(){setLoading(true);try{setRows(await request('/applications'));setError('')}catch(e){setError(e.message)}finally{setLoading(false)}}
  useEffect(()=>{if(session)load()},[session]);
  if(!session)return <Auth onLogin={login}/>;
  const visible=rows.filter(r=>(filter==='All'||r.status===filter)&&`${r.company} ${r.position} ${r.location||''}`.toLowerCase().includes(query.toLowerCase()));
  const count=s=>rows.filter(r=>r.status===s).length;
  const upcoming=rows.flatMap(r=>['interviewDate','followUpDate'].filter(k=>date(r[k])>=localToday()).map(k=>({id:r._id+k,name:r.company,type:k==='interviewDate'?'Interview':'Follow-up',date:date(r[k])}))).sort((a,b)=>a.date.localeCompare(b.date));
  async function save(body){const item=await request('/applications'+(editor.item?'/'+editor.item._id:''),{method:editor.item?'PUT':'POST',body});setRows(old=>editor.item?old.map(r=>r._id===item._id?item:r):[item,...old]);setEditor(null)}
  async function remove(r){if(!window.confirm(`Delete application for ${r.company}?`))return;try{await request('/applications/'+r._id,{method:'DELETE'});setRows(old=>old.filter(x=>x._id!==r._id))}catch(e){setError(e.message)}}
  return <>
    <header><span className="brand">◈ JobTrack</span><span className="muted">Career workspace</span><button type="button" className="secondary" onClick={logout}>Sign out</button></header>
    <main className="workspace">
      <div className="heading"><div><p className="eyebrow">YOUR CAREER, IN FOCUS</p><h1>Hello, {session.user.name.split(' ')[0]}.</h1><p className="muted">Here is your application overview.</p></div><button type="button" onClick={()=>setEditor({})}>+ Add application</button></div>
      <div className="metrics" aria-label="Application summary">{[['Total applications',rows.length],['Interviews',count('Interview')],['Offers',count('Offered')],['Rejected',count('Rejected')]].map(([k,v])=><section className="panel metric" key={k}><span>{k}</span><strong>{v}</strong></section>)}</div>
      <div className="overview">
        <section className="panel" aria-labelledby="pipeline-title"><h2 id="pipeline-title">Application pipeline</h2>{statuses.map(s=><div className="barrow" key={s}><span>{s}</span><div className="track" role="progressbar" aria-label={`${s} applications`} aria-valuemin="0" aria-valuemax={rows.length||1} aria-valuenow={count(s)}><div className={'bar '+s.toLowerCase()} style={{width:`${rows.length?count(s)/rows.length*100:0}%`}}/></div><b>{count(s)}</b></div>)}</section>
        <section className="panel" aria-labelledby="activity-title"><h2 id="activity-title">Upcoming activity</h2>{upcoming.length?upcoming.slice(0,5).map(x=><div className="event" key={x.id}><b>{x.name}</b><span>{x.type} · {x.date}</span></div>):<p className="muted">No upcoming interviews or follow-ups.</p>}</section>
      </div>
      <section className="panel" aria-labelledby="applications-title">
        <div className="heading"><h2 id="applications-title">Applications <small>{visible.length}</small></h2><div className="filters"><input aria-label="Search applications" placeholder="Search company or role" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Filter status" value={filter} onChange={e=>setFilter(e.target.value)}>{['All',...statuses].map(s=><option key={s}>{s}</option>)}</select></div></div>
        {error&&<p role="alert" className="error">{error} <button type="button" onClick={load}>Retry</button></p>}
        <div aria-live="polite">{loading?<p>Loading…</p>:visible.length?<div className="tablewrap"><table><thead><tr><th scope="col">Company / role</th><th scope="col">Status</th><th scope="col">Applied</th><th scope="col">Actions</th></tr></thead><tbody>{visible.map(r=><tr key={r._id}><td data-label="Company / role"><b>{r.company}</b><span className="muted role">{r.position} · {r.jobType}</span></td><td data-label="Status"><span className={'pill '+r.status.toLowerCase()}>{r.status}</span></td><td data-label="Applied">{date(r.appliedDate)}</td><td data-label="Actions"><button type="button" className="secondary" aria-label={`Edit ${r.company}`} onClick={()=>setEditor({item:r})}>Edit</button> <button type="button" className="danger" aria-label={`Delete ${r.company}`} onClick={()=>remove(r)}>Delete</button></td></tr>)}</tbody></table></div>:<p className="empty">No matching applications. Add an opportunity to get started.</p>}</div>
      </section>
    </main>
    {editor&&<Editor item={editor.item} onClose={()=>setEditor(null)} onSave={save}/>}
  </>;
}
