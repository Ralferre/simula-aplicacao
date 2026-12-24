import { useMemo, useEffect, useRef } from 'react';
import { listPumps, getPump } from '../../data/catalog';
import { getPressureOption } from '../../domain/catalog/pressure';
import type { Mode1Config } from '../../domain/simulation/mode1';
import { PumpSelect } from '../components/PumpSelect';
import { PressureSelect } from '../components/PressureSelect';
import { MotorSelect } from '../components/MotorSelect';
import { Telemetry } from '../components/Telemetry';
import { StatusBadge, resolveVisualState } from '../components/StatusBadge';
import { DEFAULT_RUN_PARAMS, useSimulation } from '../useSimulation';
import { useSeriesRecorder } from '../useSeriesRecorder';
import { usePersisted } from '../usePersisted';
import { defaultMotorRpm, PLATE_KW } from '../motorRpm';
import { buildRecord } from '../buildRecord';
import { CurveChart } from '../components/CurveChart';
import { PulseChart } from '../components/PulseChart';

export const Mode1Page = () => {
  const pumps = useMemo(() => listPumps(), []);
  const [pumpCode, setPumpCode] = usePersisted('m1.pumpCode', '');
  const [pressureId, setPressureId] = usePersisted('m1.pressureId', '');
  const [motorIndex, setMotorIndex] = usePersisted('m1.motorIndex', 0);
  const [gearRatio, setGearRatio] = usePersisted<number | ''>('m1.gearRatio', '');
  const [commandHz, setCommandHz] = usePersisted('m1.commandHz', 60);
  const [targetMassKg, setTargetMassKg] = usePersisted('m1.targetMassKg', 50);
  const [densityKgM3, setDensityKgM3] = usePersisted('m1.densityKgM3', 1000);
  const [totalTimeS, setTotalTimeS] = usePersisted('m1.totalTimeS', 10);

  const pump = pumpCode ? getPump(pumpCode) : null;
  const motor = pump?.motorOptions[motorIndex] ?? null;
  // Rated power: the selected motor kW; 0 (externo) means no explicit limit.
  const motorRatedPowerKw = motor && motor.motorKw > 0 ? motor.motorKw : Infinity;
  const gearRatioValid = typeof gearRatio === 'number' && gearRatio > 0;

  const { snapshot, history, status, errorMessage, send, reset } = useSimulation();
  const visual = resolveVisualState(status, snapshot, errorMessage);
  const { record } = useSeriesRecorder();

  const [rpmInput, setRpmInput] = usePersisted<number | ''>('m1.motorRpm', '');
  const motorRatedRpm = rpmInput || (motor ? defaultMotorRpm(motor.motorKw) : undefined);
  const runRef = useRef<Parameters<typeof buildRecord>[2] | null>(null);
  const recordedRef = useRef(false);
  useEffect(() => {
    if (status === 'running' || status === 'paused' || status === 'idle') {
      recordedRef.current = false;
      return;
    }
    if ((status === 'done' || status === 'fault') && snapshot && pumpCode && motor && gearRatioValid && !recordedRef.current) {
      recordedRef.current = true;
      if (runRef.current) void record('mode1', pumpCode, buildRecord(snapshot, pumpCode, runRef.current));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, snapshot]);

  const onPumpChange = (code: string) => {
    setPumpCode(code);
    const p = code ? getPump(code) : null;
    setPressureId(p?.pressures[0]?.id ?? '');
    setMotorIndex(0);
    setRpmInput('');
  };

  const start = () => {
    if (!pump || !pressureId || !motor || !gearRatioValid) return;
    const config: Mode1Config = {
      motorRatedRpm,
      pumpCode,
      pressureId,
      commandHz,
      targetMassKg,
      densityKgM3,
      motorRatedPowerKw,
      gearRatio: gearRatio as number,
      motorKw: motor.motorKw,
      gearboxModel: motor.gearboxModel,
      totalTimeS,
    };
    runRef.current = {
        pressureId,
        pressureBar: getPressureOption(pump, pressureId).bar,
        densityKgM3,
        motorRatedPowerKw: motor.motorKw,
        totalTimeS,
        gearRatio: gearRatio as number,
        motorKw: motor.motorKw,
        gearboxModel: motor.gearboxModel,
      };
    send({ type: 'start-mode1', config, params: { ...DEFAULT_RUN_PARAMS, pumpCode } });
  };

  return (
    <section className="page">
      <div className="page-head">
        <h1>Modo 1 — Ciclo por tempo</h1>
        <StatusBadge state={visual} />
      </div>

      <div className="layout">
        <form className="config" onSubmit={(e) => e.preventDefault()}>
          <label>
            Bomba
            <PumpSelect pumps={pumps} value={pumpCode} onChange={onPumpChange} />
          </label>
          <label>
            Pressão (curvas publicadas)
            <PressureSelect pump={pump} value={pressureId} onChange={setPressureId} />
          </label>
          <label>
            Motor / motoredutor
            <MotorSelect pump={pump} value={motorIndex} onChange={(i) => { setMotorIndex(i); setRpmInput(''); }} />
          </label>
          <label>
            Rotação do motor na placa (rpm, 60 Hz){motor && motor.motorKw !== PLATE_KW && !rpmInput ? ' – estimada' : ''}
            <input type="number" min={1500} max={1799} value={rpmInput || motorRatedRpm || ''}
              onChange={(e) => setRpmInput(e.target.value === '' ? '' : Number(e.target.value))} />
          </label>
          <label>
            Relação de transformação do motoredutor (a validar)
            <input type="number" value={gearRatio} min={0.1} step="any"
              placeholder="ex.: 13.52"
              onChange={(e) => setGearRatio(e.target.value === '' ? '' : Number(e.target.value))} />
          </label>
          <label>
            Velocidade comandada (Hz)
            <input type="number" value={commandHz} min={0} max={60}
              onChange={(e) => setCommandHz(Number(e.target.value))} />
          </label>
          <label>
            Peso alvo (kg)
            <input type="number" value={targetMassKg} min={0}
              onChange={(e) => setTargetMassKg(Number(e.target.value))} />
          </label>
          <label>
            Densidade (kg/m³)
            <input type="number" value={densityKgM3} min={1}
              onChange={(e) => setDensityKgM3(Number(e.target.value))} />
          </label>
          <label>
            Tempo total (s)
            <input type="number" value={totalTimeS} min={1}
              onChange={(e) => setTotalTimeS(Number(e.target.value))} />
          </label>

          <div className="actions">
            <button type="button" onClick={start}
              disabled={!pump || !pressureId || !motor || !gearRatioValid}>
              Iniciar
            </button>
            <button type="button" onClick={() => send({ type: 'pause' })}
              disabled={status !== 'running'}>Pausar</button>
            <button type="button" onClick={() => send({ type: 'resume' })}
              disabled={status !== 'paused'}>Retomar</button>
            <button type="button" onClick={reset}>Reiniciar</button>
          </div>
          {!gearRatioValid && pump && (
            <p className="alert">Informe a relação de transformação do motoredutor para iniciar.</p>
          )}
          {errorMessage && <p className="alert">{errorMessage}</p>}
          {snapshot?.alerts.map((a) => <p className="alert" key={a}>{a}</p>)}
        </form>

        <div className="telemetry-panel">
          <Telemetry snapshot={snapshot} />
          <div className="charts">
            <CurveChart pump={pump} pressureId={pressureId} snapshot={snapshot} />
            <PulseChart history={history} />
          </div>
        </div>
      </div>
    </section>
  );
};
