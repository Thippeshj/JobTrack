import {Router} from 'express';import mongoose from 'mongoose';import Application from '../models/Application.js';import {auth,wrap} from '../middleware/auth.js';
const router=Router();router.use(auth);
const fields=['company','position','location','jobType','status','appliedDate','interviewDate','followUpDate','jobUrl','notes'];
export function payload(body){const data={};for(const key of fields){if(Object.hasOwn(body||{},key)){const v=body[key];if(typeof v!=='string'&&!(v===null&&['interviewDate','followUpDate'].includes(key)))throw Object.assign(Error('Invalid '+key),{status:400});data[key]=v;}}return data;}
router.param('id',(req,res,next,id)=>mongoose.isValidObjectId(id)?next():res.status(400).json({message:'Invalid application ID'}));
router.get('/',wrap(async(req,res)=>res.json(await Application.find({userId:req.userId}).sort({createdAt:-1}))));
router.post('/',wrap(async(req,res)=>res.status(201).json(await Application.create({...payload(req.body),userId:req.userId}))));
router.get('/:id',wrap(async(req,res)=>{const item=await Application.findOne({_id:req.params.id,userId:req.userId});if(!item)return res.status(404).json({message:'Application not found'});res.json(item);}));
router.put('/:id',wrap(async(req,res)=>{const item=await Application.findOneAndUpdate({_id:req.params.id,userId:req.userId},{$set:payload(req.body)},{new:true,runValidators:true});if(!item)return res.status(404).json({message:'Application not found'});res.json(item);}));
router.delete('/:id',wrap(async(req,res)=>{const item=await Application.findOneAndDelete({_id:req.params.id,userId:req.userId});if(!item)return res.status(404).json({message:'Application not found'});res.status(204).end();}));
export default router;
