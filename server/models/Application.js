import mongoose from 'mongoose';
export const statuses=['Applied','Shortlisted','Interview','Offered','Rejected','Withdrawn'];
const schema=new mongoose.Schema({userId:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,index:true},company:{type:String,required:true,trim:true,maxlength:120},position:{type:String,required:true,trim:true,maxlength:120},location:{type:String,trim:true,maxlength:120},jobType:{type:String,enum:['Internship','Full-time','Part-time','Contract'],default:'Internship'},status:{type:String,enum:statuses,default:'Applied'},appliedDate:{type:Date,required:true},interviewDate:Date,followUpDate:Date,jobUrl:{type:String,maxlength:1000,validate:{validator:v=>!v||/^https?:\/\//i.test(v),message:'Use an HTTP or HTTPS URL'}},notes:{type:String,maxlength:3000}},{timestamps:true});
schema.index({userId:1,createdAt:-1});
export default mongoose.model('Application',schema);
