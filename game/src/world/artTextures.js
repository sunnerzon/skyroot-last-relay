// Loads the painted textures in game/art/.
import * as THREE from 'three';

async function loadTexture(name, repeats) {
  const texture = await new THREE.TextureLoader().loadAsync(`./art/${name}`);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  if (repeats) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

export async function loadArtTextures() {
  const [grass, rock, foliage] = await Promise.all([
    loadTexture('grass.webp', true), loadTexture('rock.webp', true), loadTexture('foliage.webp', false),
  ]);
  return { grass, rock, foliage };
}
