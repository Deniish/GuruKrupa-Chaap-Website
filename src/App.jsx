import { useEffect, useMemo, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import * as THREE from 'three';

const menuItems = [
  {
    title: 'Peri Peri Chaap',
    desc: 'Fiery char, citrus glaze, and a hot ember finish.',
    price: '₹120',
    image: '/assets/chaap-1.svg',
  },
  {
    title: 'Cheese Chilli Chaap',
    desc: 'Smoky skewers with molten cheese drip.',
    price: '₹140',
    image: '/assets/chaap-2.svg',
  },
  {
    title: 'Achari Soya Chaap',
    desc: 'Pickle spice, tang, and charred edges.',
    price: '₹120',
    image: '/assets/chaap-3.svg',
  },
  {
    title: 'Paneer Tikka',
    desc: 'Creamy tandoor cubes with mint ember.',
    price: '₹150',
    image: '/assets/chaap-4.svg',
  },
];

const galleryItems = [
  {
    title: 'Navratri Specials',
    subtitle: 'Tandoori & BBQ Menu Board',
    image: '/assets/menu-board-1.svg',
  },
  {
    title: 'Tandoor & Grill',
    subtitle: 'Classic Gurukrupa Favorites',
    image: '/assets/menu-board-2.svg',
  },
  {
    title: 'Festive Treats',
    subtitle: 'Veggie Specials & Fries',
    image: '/assets/menu-board-3.svg',
  },
];

const useSmokeState = () => {
  const [active, setActive] = useState(false);
  return {
    active,
    onEnter: () => setActive(true),
    onLeave: () => setActive(false),
  };
};

const useThreeBackground = (containerRef) => {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 0, 6.5);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const glowGeometry = new THREE.SphereGeometry(1.8, 64, 64);
    const glowMaterial = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        colorA: { value: new THREE.Color('#ffb347') },
        colorB: { value: new THREE.Color('#ff5f2e') },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float time;
        uniform vec3 colorA;
        uniform vec3 colorB;
        void main() {
          float glow = sin(vUv.y * 8.0 + time * 0.8) * 0.4 + 0.6;
          vec3 color = mix(colorA, colorB, vUv.y + glow * 0.2);
          float alpha = smoothstep(0.9, 0.2, distance(vUv, vec2(0.5)));
          gl_FragColor = vec4(color * glow, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
    });

    const glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);
    scene.add(glowMesh);

    const sparkGeometry = new THREE.BufferGeometry();
    const sparkCount = 200;
    const positions = new Float32Array(sparkCount * 3);
    for (let i = 0; i < sparkCount; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 6;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 6;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 3;
    }
    sparkGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const sparkMaterial = new THREE.PointsMaterial({
      color: '#ffb347',
      size: 0.04,
      transparent: true,
      opacity: 0.7,
    });
    const sparks = new THREE.Points(sparkGeometry, sparkMaterial);
    scene.add(sparks);

    let animationId;
    const clock = new THREE.Clock();

    const animate = () => {
      const elapsed = clock.getElapsedTime();
      glowMaterial.uniforms.time.value = elapsed;
      glowMesh.rotation.y = elapsed * 0.1;
      sparks.rotation.y = elapsed * -0.05;
      renderer.render(scene, camera);
      animationId = requestAnimationFrame(animate);
    };
    animate();

    const handleResize = () => {
      const { clientWidth, clientHeight } = container;
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      glowGeometry.dispose();
      glowMaterial.dispose();
      sparkGeometry.dispose();
      sparkMaterial.dispose();
      container.removeChild(renderer.domElement);
    };
  }, [containerRef]);
};

const useInteractiveCards = (containerRef) => {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const cards = Array.from(container.querySelectorAll('.menu-card'));
    const animations = cards.map((card) => {
      const xTo = gsap.quickTo(card, 'x', { duration: 0.6, ease: 'power3' });
      const yTo = gsap.quickTo(card, 'y', { duration: 0.6, ease: 'power3' });
      const rTo = gsap.quickTo(card, 'rotate', { duration: 0.6, ease: 'power3' });
      return { card, xTo, yTo, rTo };
    });

    const onMove = (event) => {
      animations.forEach(({ card, xTo, yTo, rTo }) => {
        const rect = card.getBoundingClientRect();
        const offsetX = (event.clientX - rect.left) / rect.width - 0.5;
        const offsetY = (event.clientY - rect.top) / rect.height - 0.5;
        xTo(offsetX * 20);
        yTo(offsetY * 20);
        rTo(offsetX * 6);
      });
    };

    container.addEventListener('mousemove', onMove);

    return () => {
      container.removeEventListener('mousemove', onMove);
    };
  }, [containerRef]);
};

export default function App() {
  const smoke = useSmokeState();
  const heroRef = useRef(null);
  const menuRef = useRef(null);
  const threeRef = useRef(null);
  const [isMobile, setIsMobile] = useState(false);

  const spotlightWords = useMemo(
    () => ['Smoky', 'Bold', 'Tandoori', 'Live Grill', 'Soya Chaap'],
    []
  );

  useThreeBackground(threeRef);
  useInteractiveCards(menuRef);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 768px)');
    const updateDevice = () => setIsMobile(mediaQuery.matches);
    updateDevice();
    mediaQuery.addEventListener('change', updateDevice);
    return () => mediaQuery.removeEventListener('change', updateDevice);
  }, []);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      smoothWheel: true,
      smoothTouch: false,
    });

    const raf = (time) => {
      lenis.raf(time);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);

    return () => {
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const base = document.body;
      gsap.to(base, {
        backgroundColor: '#160a0a',
        scrollTrigger: {
          trigger: '#experience',
          start: 'top 80%',
          end: 'bottom 20%',
          scrub: true,
        },
      });

      gsap.to(base, {
        backgroundColor: '#0d0d0f',
        scrollTrigger: {
          trigger: '#gallery',
          start: 'top 80%',
          end: 'bottom 20%',
          scrub: true,
        },
      });

      if (!isMobile) {
        gsap.from('.menu-card', {
          opacity: 0,
          y: 40,
          stagger: 0.15,
          duration: 1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#experience',
            start: 'top 70%',
          },
        });
      }
    }, heroRef);

    return () => ctx.revert();
  }, [isMobile]);

  return (
    <div className={`app ${smoke.active ? 'smoke-active' : ''}`} ref={heroRef}>
      <header className="hero" onMouseEnter={smoke.onEnter} onMouseLeave={smoke.onLeave}>
        <nav className="nav">
          <div className="logo">
            <img src="/assets/logo.svg" alt="Gurukrupa Chaap logo" />
            <span>Gurukrupa Chaap</span>
          </div>
          <div className="nav-links">
            <a href="#experience">Experience</a>
            <a href="#menu">Menu</a>
            <a href="#gallery">Gallery</a>
            <a href="#contact">Visit Us</a>
          </div>
          <button className="nav-cta">Order Now</button>
        </nav>

        <div className="hero-content">
          <div className="hero-copy">
            <p className="hero-pill">Live BBQ & Grilled Delights</p>
            <h1>
              Ignite your cravings with{' '}
              <span className="accent">Gurukrupa Chaap</span>.
            </h1>
            <p>
              A modern tandoor experience with interactive flame, smoky transitions, and
              horizontal scrolling specials inspired by our menu boards.
            </p>
            <div className="hero-actions">
              <button className="primary">Explore Menu</button>
              <button className="ghost">Book a Grill Slot</button>
            </div>
            <div className="hero-spotlight">
              {spotlightWords.map((word) => (
                <span key={word}>{word}</span>
              ))}
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-glow" ref={threeRef} aria-hidden="true" />
            <div className="hero-card">
              <img src="/assets/chaap-hero.svg" alt="Signature chaap" />
              <div>
                <h3>Signature Smoky Chaap</h3>
                <p>Charred, juicy, and bursting with flavor.</p>
              </div>
            </div>
          </div>
        </div>
        <div className="smoke-layer" aria-hidden="true" />
      </header>

      <section id="experience" className="experience" ref={menuRef}>
        <div className="section-heading">
          <div>
            <p className="eyebrow">Interactive Menu</p>
            <h2>3D-inspired chaap selections</h2>
          </div>
          <p className="section-sub">
            Drag your eyes across the spread — each item floats with live motion and
            smoky hover transitions.
          </p>
        </div>

        <div id="menu" className="menu-track">
          {menuItems.map((item) => (
            <article className="menu-card" key={item.title}>
              <div className="menu-media">
                <img src={item.image} alt={item.title} />
                <span className="menu-price">{item.price}</span>
              </div>
              <div className="menu-body">
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="gallery" className="gallery">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Menu Boards</p>
            <h2>Inspired by Gurukrupa highlights</h2>
          </div>
          <p className="section-sub">
            The real-world menu boards blend into the digital experience with warm
            tones and festive textures.
          </p>
        </div>

        <div className="gallery-grid">
          {galleryItems.map((item) => (
            <article key={item.title} className="gallery-card">
              <img src={item.image} alt={item.title} />
              <div>
                <h3>{item.title}</h3>
                <p>{item.subtitle}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="contact" className="contact">
        <div className="contact-card">
          <div>
            <h2>Visit Gurukrupa Chaap</h2>
            <p>
              Below Maharashtra Gramin Bank, Jalgaon · 6pm to 10pm · Monday Close
            </p>
          </div>
          <button className="primary">Reserve Tandoor Table</button>
        </div>
        <div className="footer">
          <span>© 2024 Gurukrupa Chaap</span>
          <span>Follow the smoke. Taste the fire.</span>
        </div>
      </section>
    </div>
  );
}
