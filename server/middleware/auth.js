import jwt from 'jsonwebtoken';
export function auth(req,res,next){try{const header=req.get('authorization')||'';if(!header.startsWith('Bearer '))throw Error();req.userId=jwt.verify(header.slice(7),process.env.JWT_SECRET,{algorithms:['HS256']}).sub;next();}catch{res.status(401).json({message:'Please sign in again'});}}
export const wrap=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
