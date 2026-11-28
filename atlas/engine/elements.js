const root=document.getElementById('skeletal-atlas');
const $=selector=>root.querySelector(selector);
const ui={};
root.querySelectorAll('*').forEach(node=>{
  for(const attr of node.attributes)if(attr.name.startsWith('data-'))ui[attr.name.slice(5)]=node;
});
const main=ui.scene, mainCtx=main.getContext('2d'), axial=ui.section, axialCtx=axial.getContext('2d');
