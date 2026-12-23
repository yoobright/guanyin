// Pixel rectangles include a margin for the mip chain. The painted plaster,
// timber, wall surfaces and both inscription boards share one image.
export const width=1536,height=1024,pad=7
export const panels={
 lowerEast:[0,0,640,112],lowerOuter:[640,0,640,112],
 lowerWest:[0,112,640,112],lowerPlain:[640,112,288,112],flaked:[928,112,352,112],
 upperEast:[0,224,640,112],upperOuter:[640,224,640,112],
 upperWest:[0,336,640,112],upperPlain:[640,336,640,112],
 deck:[0,448,640,112],deckOuter:[640,448,640,112],
 left:[1280,0,80,560],right:[1360,0,80,560],lime:[1440,0,96,560],
 wash:[0,560,432,464],brick:[432,560,320,120],grey:[752,560,240,120],
 timber:[432,680,560,88],red:[432,768,560,88],
 ochre:[432,856,560,88],green:[432,944,560,80],
 bare:[992,560,544,112],stone:[992,672,544,104],
 upperWash:[992,776,544,120],curb:[992,896,544,128]
}
