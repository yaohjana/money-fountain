// The ladder and daily tips share a single illustration loader.
const cardArt = (() => {
  let localPack;
  // Browsers prohibit exporting canvases containing file:// images. The bundled
  // WebP copies are only used in that mode. Hosted sites use the cached originals.
  async function loadImage(id) {
    if (location.protocol === 'file:' && !window.localCardArt) {
      localPack ||= new Promise((resolve,reject) => {
        const script = document.createElement('script');
        script.src = 'assets/local-card-art.js';
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
      });
      await localPack;
    }
    const image = new Image();
    image.src = window.localCardArt?.[id] || 'assets/'+id+'.png';
    await image.decode();
    return image;
  }

  function draw(ctx,image,id,width,height) {
    ctx.drawImage(image,0,0,width,height);
    if (id === 'pusher') {
      ctx.save();
      ctx.scale(width/1672,height/941);
      paintPusher(ctx,0,2,.67);
      ctx.restore();
    }
  }
  return {loadImage,draw};
})();
