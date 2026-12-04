import React from 'react';
import {useLanguage} from '../core/i18n';
import {formatCalculatorResult} from '../core/calculator';
import {engineering,operations,unitGroups,type Operation} from '../core/engineering-tools';
import './utilities.css';
import './desktop-tools.css';

const labels:Record<Operation,string>={det:'Matrix determinant (2 × 2)',inverse:'Matrix inverse (2 × 2)',multiply:'Matrix multiplication (2 × 2)',dot:'Vector dot product (3D)',cross:'Vector cross product (3D)',norm:'Vector magnitude (3D)',length:'Length',speed:'Speed',angle:'Angle',mass:'Mass'};
export function EngineeringCalculator(){
 const {t}=useLanguage();const [operation,setOperation]=React.useState<Operation>('det'),[left,setLeft]=React.useState('1 2 3 4'),[right,setRight]=React.useState('5 6 7 8'),[from,setFrom]=React.useState('m'),[to,setTo]=React.useState('cm'),[result,setResult]=React.useState<number[]|null>(null),[error,setError]=React.useState(false);
 const group=operation==='length'||operation==='speed'||operation==='angle'||operation==='mass'?operation:null;
 const units=group?Object.keys(unitGroups[group]):[];
 const binary=operation==='multiply'||operation==='dot'||operation==='cross';
 function clear(){setResult(null);setError(false)}
 function select(op:Operation){setOperation(op);clear();if(op==='length'||op==='speed'||op==='angle'||op==='mass'){const keys=Object.keys(unitGroups[op]);setFrom(keys[0]);setTo(keys[1]);setLeft('1')}else if(op==='det'||op==='inverse'||op==='multiply'){setLeft('1 2 3 4');setRight('5 6 7 8')}else{setLeft('1 2 3');setRight('4 5 6')}}
 function solve(){try{setResult(engineering(operation,left,right,from,to));setError(false)}catch{setResult(null);setError(true)}}
 return <form className="utility-app" onSubmit={e=>{e.preventDefault();solve()}}><h2>{t('Engineering Calculator')}</h2><p className="muted">{t('Local numerical tools. Enter values separated by spaces or commas.')}</p><label className="utility-field">{t('Operation')}<select value={operation} onChange={e=>select(e.target.value as Operation)}>{operations.map(op=><option key={op} value={op}>{t(labels[op])}</option>)}</select></label><label className="utility-field">{group?t('Value'):t('Input A')}<input maxLength={512} value={left} onChange={e=>{setLeft(e.target.value);clear()}}/></label>{binary&&<label className="utility-field">{t('Input B')}<input maxLength={512} value={right} onChange={e=>{setRight(e.target.value);clear()}}/></label>}{group&&<div className="tool-columns"><label className="utility-field">{t('From unit')}<select value={from} onChange={e=>{setFrom(e.target.value);clear()}}>{units.map(unit=><option key={unit}>{unit}</option>)}</select></label><label className="utility-field">{t('To unit')}<select value={to} onChange={e=>{setTo(e.target.value);clear()}}>{units.map(unit=><option key={unit}>{unit}</option>)}</select></label></div>}<button className="primary" type="submit">{t('Calculate')}</button><div className="engineering-result" role="status">{error?t('Invalid input or non-finite result'):result?result.map(formatCalculatorResult).join(' · '):'—'}</div>{result?.length===4&&<div className="tool-matrix" aria-hidden="true">{result.map((n,i)=><span key={i}>{formatCalculatorResult(n)}</span>)}</div>}</form>;
}
