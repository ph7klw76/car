// Source numbers correspond to the supplied IMG_#### photographs.
const areas = [
  ['Front end',1541,[
    [1541,'Front overview'],[1573,'Bonnet and grille'],[1574,'Bonnet and windscreen'],[1540,'Right headlamp and wing'],[1572,'Left headlamp and bumper'],[1542,'Left front corner']
  ]],
  ['Right side',1539,[
    [1539,'Driver’s door and mirror'],[1565,'Driver’s door trim and paint'],[1567,'Right front corner'],[1563,'Right front wheel'],[1566,'Right rear door'],[1538,'Right rear quarter'],[1564,'Right rear wheel arch','Scuff lines and a small indentation are visible above the tyre.']
  ]],
  ['Rear & boot',1534,[
    [1534,'Left rear overview'],[1536,'Tailgate and rear bumper'],[1568,'Tailgate panel'],[1537,'Right rear bumper','Small dark marks are visible near the lower bumper corner.'],[1544,'Left rear bumper'],[1545,'Boot and parcel shelf']
  ]],
  ['Left side',1543,[
    [1543,'Passenger door and mirror'],[1570,'Left door panels'],[1571,'Left front wheel'],[1569,'Left rear wheel and fuel door']
  ]],
  ['Roof & glass',1559,[
    [1558,'Front roof panel'],[1559,'Roof and aerial'],[1560,'Rear quarter glass'],[1561,'Right front window'],[1562,'Windscreen and wipers']
  ]],
  ['Dashboard',1546,[
    [1546,'Instrument cluster'],[1547,'Odometer','The display reads 67,127 km in this photograph.'],[1548,'Audio and climate controls'],[1576,'Steering controls and footwell'],[1586,'Gear selector and steering wheel'],[1557,'Passenger dashboard']
  ]],
  ['Front cabin',1584,[
    [1584,'Front cabin overview'],[1549,'Front seat cushions'],[1575,'Passenger seat and centre console'],[1555,'Front seat fabric','Light marks are visible on the fabric near the seat bolster.'],[1556,'Front footwell and console'],[1577,'Driver’s door interior'],[1585,'Passenger door interior']
  ]],
  ['Rear cabin',1550,[
    [1550,'Rear bench and footwell'],[1578,'Rear passenger space'],[1581,'Rear bench cushion'],[1553,'Rear seat fabric','Pale patches are visible on the rear seat backrest.'],[1554,'Rear headrests and glass'],[1551,'Front seat backs'],[1552,'Rear legroom'],[1579,'Rear floor and console'],[1582,'Front seat backs from above'],[1580,'Right rear door interior'],[1583,'Left rear door interior'],[1587,'Headlining and cabin light']
  ]]
].map(([name,cover,items],i)=>({name,cover,photos:items.map(([id,title,note])=>({id,title,note,area:i}))}));
const photos=areas.flatMap(a=>a.photos);
const byId=id=>photos.find(p=>p.id===+id);

