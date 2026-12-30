const fs=require('fs');
const path=require('path');
const multer=require('multer');

const uploadRoot=path.join(__dirname,'../../uploads');
for(const folder of ['images','books','profiles','digital','documents'])fs.mkdirSync(path.join(uploadRoot,folder),{recursive:true});

const storage=multer.diskStorage({
  destination:(req,file,cb)=>{
    const folder=file.fieldname==='profile'? 'profiles':file.fieldname==='cover'? 'books':file.fieldname==='digital'? 'digital':'documents';
    cb(null,path.join(uploadRoot,folder));
  },
  filename:(req,file,cb)=>{
    const folder=file.fieldname==='profile'? 'profiles':file.fieldname==='cover'? 'books':file.fieldname==='digital'? 'digital':'documents';
    const safeName=path.basename(file.originalname).replace(/[^a-zA-Z0-9_.-]/g,'_');
    cb(null,`${Date.now()}-${req.session?.user?.id||'public'}-${safeName}`);
  }
});

function imageOnly(_req,file,cb){
  if(['image/jpeg','image/png','image/webp'].includes(file.mimetype)) return cb(null,true);
  cb(new Error('Only JPEG, PNG and WebP images are allowed'));
}

const imageUpload=multer({storage,limits:{fileSize:5*1024*1024},fileFilter:imageOnly});
const documentUpload=multer({storage,limits:{fileSize:25*1024*1024}});
module.exports={imageUpload,documentUpload,uploadRoot};
