import mongoose from "mongoose";
const schema = new mongoose.Schema({userId:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},kind:{type:String,enum:["sheet","contest"],required:true},resourceId:{type:String,required:true,maxlength:120},favorite:{type:Boolean,default:false},favoritedAt:Date,lastOpenedAt:Date},{timestamps:true});
schema.index({userId:1,kind:1,resourceId:1},{unique:true});
export default mongoose.model("SavedItem",schema);
