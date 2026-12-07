"use client";

import { useMemo } from "react";

import Particles, { ParticlesProvider } from "@tsparticles/react";
import { type Engine, type ISourceOptions } from "@tsparticles/engine";
import { loadFull } from "tsparticles";

// Must be a stable reference: ParticlesProvider runs it once per app lifetime
const initParticles = async (engine: Engine) => {
  await loadFull(engine);
};

export default function WinningEffect() {

  const options: ISourceOptions = useMemo(
    () => ({
      fullScreen: {
        zIndex: 1,
      },
      emitters: [
        {
          position: {
            x: 50,
            y: 100,
          },
          rate: {
            quantity: 10,
            delay: 0.15,
          },
          life: {
            count: 1,
            duration: 2,
            delay: 0,
          },
        },
        {
          position: {
            x: 25,
            y: 100,
          },
          rate: {
            quantity: 10,
            delay: 0.15,
          },
          life: {
            count: 1,
            duration: 2,
            delay: 0,
          },
        },
        {
          position: {
            x: 75,
            y: 100,
          },
          rate: {
            quantity: 10,
            delay: 0.15,
          },
          life: {
            count: 1,
            duration: 2,
            delay: 0,
          },
        },
      ],
      particles: {
        color: {
          value: ["#1E00FF", "#FF0061", "#E1FF00", "#00FF9E"],
        },
        move: {
          decay: 0.02,
          direction: "top",
          enable: true,
          gravity: {
            enable: true,
          },
          outModes: {
            top: "none",
            default: "destroy",
          },
          speed: {
            min: 50,
            max: 100,
          },
        },
        number: {
          value: 0,
        },
        opacity: {
          value: 1,
        },
        rotate: {
          value: {
            min: 0,
            max: 360,
          },
          direction: "random",
          animation: {
            enable: true,
            speed: 30,
          },
        },
        tilt: {
          direction: "random",
          enable: true,
          value: {
            min: 0,
            max: 360,
          },
          animation: {
            enable: true,
            speed: 30,
          },
        },
        size: {
          value: 3,
          animation: {
            enable: true,
            startValue: "min",
            count: 1,
            speed: 16,
            sync: true,
          },
        },
        roll: {
          darken: {
            enable: true,
            value: 25,
          },
          enlighten: {
            enable: true,
            value: 25,
          },
          enable: true,
          speed: {
            min: 5,
            max: 15,
          },
        },
        wobble: {
          distance: 30,
          enable: true,
          speed: {
            min: -7,
            max: 7,
          },
        },
        shape: {
          type: ["circle", "square"],
          options: {},
        },
      },
      responsive: [
        {
          maxWidth: 1024,
          options: {
            particles: {
              move: {
                speed: {
                  min: 33,
                  max: 66,
                },
              },
            },
          },
        },
      ],
    }),
    []
  );

  // ParticlesProvider renders its children only after the engine is initialized
  return (
    <ParticlesProvider init={initParticles}>
      <Particles id="tsparticles" options={options} />
    </ParticlesProvider>
  );
}
