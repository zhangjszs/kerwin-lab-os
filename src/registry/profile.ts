// Public profile facts from the existing personal site's About page and README.
export const profile={
 name:'Kerwin Zhang',
 summary:'Computer science background, with FSAC autonomous-vehicle project experience. I focus on practical engineering across perception, localization, planning and control, and build interactive tools to make complex systems easier to understand.',
 interests:[
  {id:'robotics',title:'Robotics & autonomous systems',description:'ROS 2, LiDAR perception, system integration and reproducible simulation.',tags:['C++','Python','ROS 2','LiDAR']},
  {id:'visualization',title:'Scientific visualization',description:'Interactive physics models, synchronized rendering and engineering education.',tags:['TypeScript','React','Three.js']},
  {id:'data-tools',title:'Data & engineering tools',description:'Data analysis workflows, public technical documentation and software verification.',tags:['Python','Web','CI']}
 ],
 background:[
  {title:'Computer science & technology',detail:'Computer science background with an interest in practical robotics and software engineering.'},
  {title:'FSAC autonomous-vehicle projects',detail:'Team project participation, workspace integration and simulation verification.'}
 ],
 about:'https://zhangjszs.github.io/about/',
 github:'https://github.com/zhangjszs',
 homepage:'https://zhangjszs.github.io/',
 email:'zhangjszs@foxmail.com'
} as const;

// Public owner contact links and independently hosted projects. Add X only after confirmation.
export const HUAT_LABWORK_URL='https://huat-kerwin-labwork.pages.dev/';

export const contactLinks=[
 {label:'Email',href:'mailto:'+profile.email,value:profile.email,icon:'contacts'},
 {label:'GitHub profile',href:profile.github,value:'github.com/zhangjszs',icon:'github'},
 {label:'Personal homepage',href:profile.homepage,value:'zhangjszs.github.io',icon:'globe'},
 {label:'Return to HUAT Win7 Lab',href:HUAT_LABWORK_URL,value:'huat-kerwin-labwork.pages.dev',icon:'external'},
 {label:'CSDN',href:'https://blog.csdn.net/zcw_jszs',value:'blog.csdn.net/zcw_jszs',icon:'note'},
 {label:'CNBlogs',href:'https://www.cnblogs.com/jszs0013/',value:'cnblogs.com/jszs0013',icon:'note'}
] as const;
