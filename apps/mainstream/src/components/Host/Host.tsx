import React, {FunctionComponent, useEffect, useState} from "react";
import {useMultiplayerState} from "playroomkit";
import {AutoComplete, Button, Select, Slider} from "antd";
import {usePrompt} from "../../hooks/usePrompt";
import {getSeeds, mainstreamApi, markSeen} from "@host/shared";
import {defaultGameState, GameState} from "../../model/GameState";

const Host: FunctionComponent = () => {
  const prompt = usePrompt();
  const [authorized, setAuthorized] = useState<boolean>(false);
  const [gameState, setGameState] = useMultiplayerState('gameState', defaultGameState);
  const [time, setTime] = useMultiplayerState<number>('time', defaultGameState.solvingTime);
  const {started, finished, countdown, revealAnswers, riddleIndex, riddles, solvingTime} = gameState;

  // ekran konfiguracji: wartości startowe z useConfig
  const [seed, setSeed] = useState<string | undefined>();
  const [themes, setThemes] = useState<string[]>();
  const [riddlesLength, setRiddlesLength] = useState<number>(defaultGameState.totalRounds);
  const [solvingSeconds, setSolvingSeconds] = useState<number>(defaultGameState.solvingTime);
  const [seedOptions, setSeedOptions] = useState<string[]>([]);
  const [seedSearch, setSeedSearch] = useState<string>();
  const [themeOptions, setThemeOptions] = useState<string[]>([]);
  const [starting, setStarting] = useState<boolean>(false);
  const [setupError, setSetupError] = useState<string>();

  const updateGameState = (update: Partial<GameState>) => {
    setGameState({...gameState, ...update});
  }

  // opcje konfiguracji z Supabase: seedy z seen_items (game = mainstream), motywy z ms_riddles.themes
  useEffect(() => {
    getSeeds('mainstream').then(setSeedOptions);
    mainstreamApi.getThemes().then(setThemeOptions);
  }, []);

  useEffect( () => {
    const checkPassword = async () => {
      while (true) {
        const password = await prompt();
        if (password === '2274') {
          setAuthorized(true);
          break;
        }
      }
    };

    checkPassword();
  }, []);

  useEffect(() => {
    const countDown = () => {
      setTime(Math.max(time - 1000, 0));
    }

    let timer: ReturnType<typeof setTimeout>;

    if (time > 0 && countdown) {
      if (time === solvingTime) {
        setTime(time - 1);
      }
      timer = setTimeout(countDown, 1000);
    } else {
      updateGameState({countdown: false});
    }
    return () => clearTimeout(timer);
  }, [time, countdown]);

  if (!authorized) {
    return null;
  }

  // host losuje zagadki z Supabase i startuje grę (stan jest współdzielony przez playroom)
  const onStart = async () => {
    setStarting(true);
    setSetupError(undefined);
    const normalizedSeed = seed?.trim().toLowerCase() || undefined;
    const drawn = await mainstreamApi.getRiddles({seed: normalizedSeed, count: riddlesLength, themes});
    setStarting(false);
    if (drawn.length === 0) {
      setSetupError('Brak zagadek do wylosowania dla tych ustawień');
      return;
    }
    const newSolvingTime = solvingSeconds * 1000;
    setTime(newSolvingTime);
    updateGameState({
      riddles: drawn,
      seed: normalizedSeed,
      themes,
      solvingTime: newSolvingTime,
      totalRounds: drawn.length,
      riddleIndex: 0,
      started: true
    });
  }

  const seedValues = seedSearch && !seedOptions.includes(seedSearch) ? [...seedOptions, seedSearch] : seedOptions;

  const renderSetup = () => (
    <div className="host host-setup">
      <label>Seed (pamięta pokazane zagadki)</label>
      <AutoComplete
        value={seed}
        options={seedValues.map(value => ({value}))}
        onSelect={setSeed}
        onSearch={setSeedSearch}
        onChange={setSeed}
        placeholder="Seed (opcjonalnie)"
        allowClear
      />
      <label>Motywy (puste = wszystkie poza „pl”)</label>
      <Select
        mode="multiple"
        allowClear
        placeholder="Motywy"
        value={themes}
        onChange={setThemes}
        options={themeOptions.map(value => ({value, label: value}))}
      />
      <label>Liczba zagadek: {riddlesLength}</label>
      <Slider value={riddlesLength} min={1} max={20} onChange={setRiddlesLength}/>
      <label>Czas na odpowiedź: {solvingSeconds} s</label>
      <Slider value={solvingSeconds} min={10} max={180} step={10} onChange={setSolvingSeconds}/>
      {setupError && <span className="error">{setupError}</span>}
      <Button block loading={starting} onClick={onStart}>Start</Button>
    </div>
  )

  if (!started) {
    return renderSetup();
  }

  const onPause = () => updateGameState({countdown: false});
  const onResume = () => updateGameState({countdown: true});
  const onNext = () => {
    onPause();
    setTime(solvingTime);
    updateGameState({riddleIndex: gameState.riddleIndex + 1});
  }
  const onPrevious = () => {
    onPause();
    setTime(solvingTime);
    updateGameState({riddleIndex: gameState.riddleIndex - 1});
  }

  const onReveal = () => {
    updateGameState({
      revealAnswers: true,
      finished: false,
      riddleIndex: 0
    });
  }

  const onFinished = () => {
    // zapamiętaj pokazane zagadki, żeby seed nie dostał ich w kolejnym quizie
    markSeen('mainstream', gameState.seed, riddles.map(r => r.id));
    updateGameState({
      countdown: false,
      finished: true
    });
  }

  return (
    <div className="host">
      <button disabled={finished || revealAnswers || countdown || time === 0} onClick={onResume}>Wznów</button>
      <button disabled={finished || revealAnswers || !countdown} onClick={onPause}>Pauza</button>
      <button disabled={finished || countdown || riddleIndex === riddles.length - 1} onClick={onNext}>Następny</button>
      <button disabled={finished || countdown || riddleIndex === 0} onClick={onPrevious}>Poprzedni</button>
      <button disabled={!finished || revealAnswers} onClick={onReveal}>Pokaż odpowiedzi</button>
      <button disabled={finished} onClick={onFinished}>Koniec gry</button>
      {riddles.map(r => r.answer).join(', ')}
    </div>
  )
}
export default Host;
