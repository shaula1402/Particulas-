<template>
  <TresGroup v-if="isReady">
    <TresPoints ref="pointsRef">
      <TresBufferGeometry ref="geometryRef" />
      <TresPointsMaterial 
        :size="0.04" 
        color="#746f29" 
        :transparent="true" 
        :opacity="0.8"
        :size-attenuation="true"
        :blending="THREE.AdditiveBlending"
      />
    </TresPoints>
  </TresGroup>
  
  <TresAmbientLight :intensity="1.5" />
  <TresDirectionalLight :position="[5, 5, 5]" :intensity="1" />
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import * as THREE from 'three'
// 1. Cambiamos STLLoader por GLTFLoader
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader'
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const geometryRef = ref(null)
const pointsRef = ref(null)
const isReady = ref(false)

// Configuración técnica unificada
const particleCount = 20000 
const currentPositions = new Float32Array(particleCount * 3)

const loadModels = async () => {
  // 2. Instanciamos el GLTFLoader
  const loader = new GLTFLoader()
  const urls = [
    '/models/Bunny.glb',
    '/models/butterfly.glb',
    '/models/little_monster.glb',
    '/models/Mosca.glb',
    '/models/Paloma.glb'
  ]

  try {
    const geometriesData = await Promise.all(urls.map(async (url) => {
      // 3. Carga asíncrona del GLB
      const gltf = await loader.loadAsync(url)
      
      // 4. Extraer la primera malla (Mesh) que se encuentre en la escena del GLB
      let meshToSample = null
      gltf.scene.traverse((child) => {
        if (child.isMesh && !meshToSample) {
          meshToSample = child
        }
      })

      if (!meshToSample) {
        throw new Error(`No se encontró ninguna malla (Mesh) en el archivo: ${url}`)
      }

      // Clonamos la geometría para no alterar el archivo original si se reutiliza
      const geo = meshToSample.geometry.clone()
      
      // Aplicamos las transformaciones físicas que tenías orientadas al espacio global
      geo.rotateX(-Math.PI / 2) 
      geo.center() 

      geo.computeBoundingSphere()
      if (geo.boundingSphere && geo.boundingSphere.radius > 0) {
        const scale = 3 / geo.boundingSphere.radius
        geo.scale(scale, scale, scale)
      } else {
        console.warn(`El modelo en ${url} tiene un radio de 0 o inválido.`)
      }

      // 5. Muestreo de puntos en la superficie de la malla recuperada del GLB
      const tempMesh = new THREE.Mesh(geo)
      const sampler = new MeshSurfaceSampler(tempMesh).build()
      const sampledPoints = new Float32Array(particleCount * 3)
      const tempVec = new THREE.Vector3()

      for (let i = 0; i < particleCount; i++) {
        sampler.sample(tempVec)
        sampledPoints[i * 3] = tempVec.x
        sampledPoints[i * 3 + 1] = tempVec.y
        sampledPoints[i * 3 + 2] = tempVec.z
      }
      return sampledPoints
    }))

    // Inicializamos el primer modelo en el contenedor de posiciones actuales
    currentPositions.set(geometriesData[0])
    isReady.value = true

    // Esperamos al renderizado de TresJS para asignarle los atributos a la geometría
    nextTick(() => {
      if (geometryRef.value) {
        geometryRef.value.setAttribute(
          'position', 
          new THREE.BufferAttribute(currentPositions, 3)
        )
        setupScrollAnimation(geometriesData)
      }
    })
  } catch (err) {
    console.error("Error cargando o procesando los modelos GLB:", err)
  }
}

const setupScrollAnimation = (geometriesData) => {
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: '#scroll-wrapper',
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1.5,
    }
  })

  for (let i = 0; i < geometriesData.length - 1; i++) {
    tl.to(currentPositions, {
      endArray: geometriesData[i + 1],
      duration: 1,
      ease: "power2.inOut",
      onUpdate: () => {
        if (geometryRef.value && geometryRef.value.attributes.position) {
          geometryRef.value.attributes.position.needsUpdate = true
        }
      }
    })
  }
}

onMounted(() => {
  loadModels()
})
</script>