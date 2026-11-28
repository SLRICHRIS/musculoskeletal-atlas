const calibration=projectData.calibration;
const refVertebra=calibration.vertebrae;
const conditionCases=projectData.conditions;
const caseById=new Map(conditionCases.map(c=>[c.id,c]));
const caseDefinitions=conditionCases.reduce((groups,c)=>{(groups[c.group]??=[]).push(c);return groups;},{});
const evidence=Object.fromEntries(conditionCases.map(c=>[c.id,c.source]));
const internalOnly=new Set(['osteoporosis','lytic','sacro','carpal']);
const caseState={id:'scoliosis',amount:100,view:'local',posture:'standing',guide:'off',sites:'both',yaw:Math.PI/2,pitch:0,playing:false,paused:false,start:0,last:0};
const activeCase=()=>caseById.get(caseState.id);
