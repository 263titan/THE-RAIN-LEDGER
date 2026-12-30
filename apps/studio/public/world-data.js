export const locations = [
  ["great-zimbabwe","GREAT ZIMBABWE","Masvingo / stone city","Granite outcrops, dry-stone enclosures and the Great Enclosure.","great-zimbabwe",0xc49b63],
  ["victoria-falls","VICTORIA FALLS","Zambezi / basalt gorge","The Zambezi approaches a basalt cleft, drops into the gorge and feeds a rainforest ecosystem.","victoria-falls",0x76b8c0],
  ["harare-cbd","HARARE CBD","Capital / commercial core","A dense capital-city district with glass, concrete, masonry, retail frontages and mixed-use towers.","harare-cbd",0xc49b63],
  ["masvingo-cbd","MASVINGO CBD","Southern region / town centre","A lower-rise regional centre with mixed masonry shops, civic buildings and residential streets.","masvingo-cbd",0xb9a27b],
  ["mutare-cbd","MUTARE CBD","Manicaland / Eastern Highlands","A compact commercial centre with varied shopfronts, residential roofs and Eastern Highlands terrain.","mutare-cbd",0x83a995],
  ["gweru","GWERU","Midlands / urban centre","A Midlands city scene with commercial streets, civic forms, residential compounds and plateau horizons.","gweru",0xc1a36d],
  ["bulawayo","BULAWAYO","South-west / broad avenues","A broad-avenue urban composition with masonry façades, mature trees and a warmer, drier setting.","bulawayo",0xb7a078],
  ["chivhu","CHIVHU","Road town / Part I","A road-oriented small-town setting with service yards, roadside commerce and open countryside.","chivhu",0xb88b5e],
  ["kariba","LAKE KARIBA","Zambezi basin / Part II","An inland-water horizon, rocky shoreline, ridges and a small working jetty.","kariba",0x6da9b0],
  ["gokwe","GOKWE REGION","Settlement / Part II–III","A rural settlement edge with cultivated plots, paths, homesteads and a shared water point.","gokwe",0x9caa72],
  ["floodplain","THE FLOODPLAIN","Fictional / water route","A fictional lowland crossed by old water routes and newer boundaries.","floodplain",0x9b8060],
].map(([id,name,short,description,environment,color])=>({
  id,name,short,description,environment,color,
  environmentLabel: name + " / VISUAL STUDY — NOT TO SCALE",
}));
