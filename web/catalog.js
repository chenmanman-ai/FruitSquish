import * as orange from './orange.js'
import * as watermelon from './watermelon/index.js'
import * as grape from './grape/index.js'
export const catalog=[
 {module:orange,name:'鲜橙',hint:'按住橙子捏破橙皮，拖动拉伸果肉',sounds:['soft.wav','snap.wav','snap.wav'],
 reactions:['按压橙子','捏破橙皮','拉扯果肉','揉捏果肉']},
 {module:watermelon,rind:true,name:'西瓜',hint:'点一下瓜皮起裂，重复点按扩大裂口',sounds:['watermelon/tap.wav','watermelon/crack.wav','watermelon/juice.wav'],rub:'watermelon/knead.wav',
 reactions:['轻裂露红瓤','捏开深裂口','拉开瓜皮和红瓤','深捏揉成瓜泥']},
 {module:grape,name:'青提',hint:'点一颗青提捏破，按住拖动揉拉',sounds:['grape/tap.wav','grape/pop.wav','grape/juice.wav'],rub:'grape/knead.wav',
 reactions:['按破单颗青提','捏破薄皮','拉扯果肉','揉成青提软团']}
]
