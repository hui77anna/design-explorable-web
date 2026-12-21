 // No. 77. The oval house number sits on the rail below the fanlight.
 const address=G(entry,0,1.66,.446)
 for(const [r,z,c] of [[.362,0,umber],[.336,.042,brass],[.291,.068,'#163c42']]){
  disk(address,0,0,z,r,.064,c,24).scale.x*=1.84
 }
 for(const x of [-.425,.425])ball(address,x,0,.111,.035,.035,.024,brass)
 // Cut the two sevens from the same brass pattern, with a curved foot.
 const seven=new T.Shape()
 seven.moveTo(-.128,.178);seven.lineTo(.122,.178);seven.lineTo(.122,.125)
 seven.quadraticCurveTo(.006,-.032,.002,-.178);seven.lineTo(-.088,-.178)
 seven.quadraticCurveTo(-.061,-.018,.048,.114);seven.lineTo(-.072,.114)
 seven.lineTo(-.093,.069);seven.lineTo(-.128,.069);seven.closePath()
 for(const x of [-.159,.159]){
  shape(address,'house-seven',()=>new T.ExtrudeGeometry(seven,{
   depth:.017,bevelThickness:.005,bevelSize:.005,bevelSegments:1,curveSegments:5
  }),bright,x,0,.106,1,1,1,true)
 }
