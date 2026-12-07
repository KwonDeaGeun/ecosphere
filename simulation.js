"use strict";

// 외부 라이브러리 없이 작성한 4단계 먹이사슬 모델
const INITIAL = [160, 55, 18, 6];
const MAXIMUM = [240, 100, 45, 22];

let populations = INITIAL.slice();
let simTime = 0;
let history = [];

function saveHistory() {
  history.push({ time: simTime, values: populations.slice() });
  if (history.length > 200) history.shift();
}

function resetSimulation() {
  populations = INITIAL.slice();
  simTime = 0;
  history = [];
  saveHistory();
}

function setPopulation(level, count) {
  const value = Math.max(0, Math.min(MAXIMUM[level], Number(count)));
  populations[level] = value;
  if (history.length > 0) history[history.length - 1] = {
    time: simTime, values: populations.slice()
  };
}

// 먹이의 수가 많아도 포식량이 무한히 증가하지 않는 단순한 계산식
function eating(prey, predator, rate, half) {
  return rate * prey * predator / (half + prey);
}

function stepSimulation(dt) {
  const [p, a, b, c] = populations;
  const eat1 = eating(p, a, 0.42, 80);
  const eat2 = eating(a, b, 0.27, 25);
  const eat3 = eating(b, c, 0.20, 10);

  const growth = 0.26 * p * (1 - p / 275); // 생산자의 번식
  const change = [
    growth - eat1,
    0.37 * eat1 - 0.043 * a - eat2,
    0.50 * eat2 - 0.050 * b - eat3,
    0.43 * eat3 - 0.055 * c
  ];

  for (let i = 0; i < 4; i++) {
    populations[i] = Math.max(0, Math.min(MAXIMUM[i], populations[i] + change[i] * dt));
    if (populations[i] < 0.005) populations[i] = 0;
  }
  simTime += dt;

  // 0.5일마다 그래프에 그릴 기록을 남긴다.
  if (history.length === 0 || simTime - history[history.length - 1].time >= 0.5) {
    saveHistory();
  }
}

function getCounts() {
  return populations.map(n => Math.round(n));
}

function getEnergy() {
  // 실제 에너지 측정값이 아닌 교육용 상대 지표
  const e0 = populations[0] * 6;
  const e1 = e0 * 0.1 * Math.min(1, populations[1] / 25);
  const e2 = e1 * 0.1 * Math.min(1, populations[2] / 8);
  const e3 = e2 * 0.1 * Math.min(1, populations[3] / 3);
  return [e0, e1, e2, e3];
}

resetSimulation();
