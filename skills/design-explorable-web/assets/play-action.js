/* One local gesture at a time per channel. All callbacks are synchronous.
   check returns an empty value if allowed, otherwise a user-facing reason.
   Only apply changes the underlying state. Presentations can be interrupted. */
(function(root){
 'use strict'
 function createPlayAction({check=()=>null,apply,render}){
  if(typeof apply!=='function'||typeof render!=='function'||typeof check!=='function')
   throw new TypeError('Expected check, apply and render functions')
  let current=null
  function begin(target,value){
   current?.cancel()
   const handle={
    update(next){
     if(current!==handle)return false
     value=next
     render({phase:'preview',target,value,reason:check(target,value)})
     return true
    },
    cancel(){
     if(current!==handle)return false
     current=null
     render({phase:'cancelled',target,value})
     return true
    },
    commit(finalValue=value){
     if(current!==handle)return false
     current=null
     const reason=check(target,finalValue)
     if(reason){
      render({phase:'blocked',target,value:finalValue,reason})
      return false
     }
     const result=apply(target,finalValue)
     render({phase:'committed',target,value:finalValue,result})
     return true
    }
   }
   current=handle
   handle.update(value)
   return handle
  }
  return {begin,cancel:()=>current?.cancel()??false}
 }
 root.createPlayAction=createPlayAction
})(globalThis)
