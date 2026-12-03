import {Router} from "express";
import userAuth from "../../middleware/userAuth.js";
import SavedItem from "../models/savedItem.js";
const router=Router(); router.use(userAuth);
router.get("/:kind",async(req,res)=>{const {kind}=req.params;if(!["sheet","contest"].includes(kind))return res.status(400).json({success:false,message:"Invalid kind"});res.json({success:true,items:await SavedItem.find({userId:req.userId,kind}).sort({updatedAt:-1}).limit(500).lean()});});
router.put("/:kind/:resourceId",async(req,res)=>{const {kind,resourceId}=req.params;const {favorite,opened}=req.body||{};if(!["sheet","contest"].includes(kind)||! /^[a-zA-Z0-9_-]{1,120}$/.test(resourceId)|| (typeof favorite!=="boolean"&&opened!==true))return res.status(400).json({success:false,message:"Invalid input"});const set={};if(typeof favorite==="boolean"){set.favorite=favorite;set.favoritedAt=favorite?new Date():null;}if(opened===true)set.lastOpenedAt=new Date();const item=await SavedItem.findOneAndUpdate({userId:req.userId,kind,resourceId},{$set:set},{upsert:true,new:true,runValidators:true});res.json({success:true,item});});
export default router;
