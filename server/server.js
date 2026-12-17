import 'dotenv/config';import mongoose from 'mongoose';import app from './app.js';
if(!process.env.MONGO_URI||!process.env.JWT_SECRET||process.env.JWT_SECRET.length<32||process.env.JWT_SECRET.startsWith('replace_'))throw Error('Configure MONGO_URI and a strong JWT_SECRET in .env');
await mongoose.connect(process.env.MONGO_URI);app.listen(process.env.PORT||5000,()=>console.log('JobTrack API ready'));
