/**
 * Main Canvas renderer orchestrating sky-whale parallax backdrop, dock platforms,
 * winding ion conduits, four-pole winch assembly, hazards, shadow replay, and FX.
 */

import { WORLD_WIDTH, WORLD_HEIGHT } from './constants.js';
import {
  drawSkyBackdrop,
  drawCloudLayer,
  drawSkyWhales,
  drawAmbientMotes,
  drawPlatforms,
} from './render-world.js';
import {
  drawWindingTube,
  drawEmitterAndCollector,
  drawFieldNodes,
} from './render-conduit.js';
import {
  drawIons,
  drawPlayerAssembly,
  drawShadowEcho,
  drawSnappingCables,
  drawParticles,
  drawFloatingTexts,
  drawDamageVignette,
} from './render-entities.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = WORLD_WIDTH * dpr;
    this.canvas.height = WORLD_HEIGHT * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  render(state) {
    const {
      level,
      ambient,
      player,
      ions,
      nodes,
      cables,
      shadowRecorder,
      particles,
      floatingTexts,
      collectedIons,
      time,
      shake,
      reducedMotion,
    } = state;

    const ctx = this.ctx;
    ctx.save();

    // Subtle micro screen shake on impact / snap
    if (!reducedMotion && shake > 0.05) {
      const sx = (Math.random() - 0.5) * shake * 10;
      const sy = (Math.random() - 0.5) * shake * 10;
      ctx.translate(sx, sy);
    }

    // 1. Sky, far clouds, and majestic drifting sky-whales
    drawSkyBackdrop(ctx, level, time);
    drawSkyWhales(ctx, ambient.whales, 2);
    drawCloudLayer(ctx, ambient.clouds, 0);
    drawSkyWhales(ctx, ambient.whales, 1);
    drawSkyWhales(ctx, ambient.whales, 0);
    drawCloudLayer(ctx, ambient.clouds, 1);
    drawAmbientMotes(ctx, ambient.motes);

    // 2. Floating dock platforms & conduit tubes
    drawPlatforms(ctx, level.platforms, time);
    drawWindingTube(ctx, level, time, player.fieldMode, reducedMotion);
    drawEmitterAndCollector(ctx, level, time, collectedIons);

    // 3. Hazards (snapping winch cables & field nodes)
    drawSnappingCables(ctx, cables, time, reducedMotion);
    drawFieldNodes(ctx, nodes, time);

    // 4. Ions, 3s trailing shadow echo, and player winch assembly
    drawIons(ctx, ions, time);
    drawShadowEcho(ctx, shadowRecorder, time, reducedMotion);
    drawPlayerAssembly(ctx, player, time, reducedMotion);

    // 5. Foreground particles, feedback callouts, subtle lower clouds, vignette
    drawParticles(ctx, particles);
    drawFloatingTexts(ctx, floatingTexts);
    drawCloudLayer(ctx, ambient.clouds, 2);
    drawDamageVignette(ctx, player.hitFlash);

    ctx.restore();
  }
}
