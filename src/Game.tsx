import { useEffect, useRef, useState } from 'react';
import { assess } from './core';
import { SKILL_LABEL, SUBJECT_LABEL } from './curriculum';
import { Icon } from './Icons';
import { finishInput } from './useViewport';
import type { Question } from './types';

export function Game({
  questions,
  onRecord,
  onExit,
  onComplete,
}: {
  questions: Question[];
  onRecord: (q: Question, retries: number, hinted: boolean) => Promise<number>;
  onExit: () => void;
  onComplete: (stars: number) => void;
}) {
  const [index, setIndex] = useState(0),
    q = questions[index];
  const [answer, setAnswer] = useState(''),
    [selectedTiles, setTiles] = useState<number[]>([]);
  const [bins, setBins] = useState<number[]>(Array(q.groups || 0).fill(0));
  const [retries, setRetries] = useState(0),
    [hinted, setHinted] = useState(false);
  const [feedback, setFeedback] = useState(''),
    [correct, setCorrect] = useState(false),
    [busy, setBusy] = useState(false);
  const [stars, setStars] = useState(0),
    [voiceNote, setVoiceNote] = useState('');
  const pending = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    setAnswer('');
    setTiles([]);
    setBins(Array(q.groups || 0).fill(0));
    setRetries(0);
    setHinted(false);
    setFeedback('');
    setCorrect(false);
    setVoiceNote('');
    heading.current?.focus();
    return () => {
      window.speechSynthesis?.cancel();
    };
  }, [q]);
  const listen = () => {
    if (!('speechSynthesis' in window)) {
      setVoiceNote(`此浏览器不支持朗读。文字提示：${q.speech}`);
      setHinted(true);
      return;
    }
    const lang = q.subject === 'english' ? 'en' : 'zh';
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find((v) => v.localService && v.lang.toLowerCase().startsWith(lang));
    if (!voice) {
      setVoiceNote(
        `没有找到本地${lang === 'en' ? '英语' : '中文'}语音。文字提示：${q.speech}。可在系统设置中安装语音包。`,
      );
      setHinted(true);
      return;
    }
    window.speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(q.speech);
    speech.voice = voice;
    speech.lang = voice.lang;
    speech.rate = 0.8;
    speech.onerror = () => {
      setVoiceNote(`朗读不可用。文字提示：${q.speech}`);
      setHinted(true);
    };
    window.speechSynthesis.speak(speech);
    setVoiceNote('正在使用本地语音朗读。');
  };
  const submit = async () => {
    if (pending.current || correct) return;
    let candidate = answer;
    if (q.kind === 'order') candidate = selectedTiles.map((i) => q.tiles![i]).join('|');
    if (q.kind === 'divide') {
      if (bins.reduce((a, b) => a + b, 0) !== q.total || new Set(bins).size !== 1)
        candidate = 'not-equal';
      else candidate = String(bins[0]);
    }
    if (!candidate || (q.kind === 'order' && selectedTiles.length !== q.tiles?.length)) {
      setFeedback('先完成操作，再让海鸥来检查吧。');
      return;
    }
    if (!assess(q, candidate)) {
      setRetries((n) => n + 1);
      setFeedback(
        q.kind === 'divide'
          ? '再看看：胡萝卜分完了吗？每只兔子一样多吗？'
          : '再想一想，你可以点「给我一点提示」后重试。',
      );
      return;
    }
    pending.current = true;
    setBusy(true);
    try {
      const earned = await onRecord(q, retries, hinted);
      setStars((n) => n + earned);
      setCorrect(true);
      setFeedback(`做到了！获得 ${earned} 颗星星。${q.explanation}`);
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : '保存失败，请稍后重试。');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  const changeBin = (i: number, delta: number) => {
    if (correct || busy) return;
    const sum = bins.reduce((a, b) => a + b, 0);
    if (delta > 0 && sum >= q.total!) return;
    if (delta < 0 && bins[i] <= 0) return;
    setBins((b) => b.map((n, j) => (i === j ? n + delta : n)));
    setFeedback('');
  };
  const remaining = q.total! - bins.reduce((a, b) => a + b, 0);
  return (
    <section className="game-page">
      <div className="game-top">
        <button className="text-button" onClick={onExit}>
          <Icon name="close" /> 结束本轮
        </button>
        <span>
          {SUBJECT_LABEL[q.subject]}探险 · {SKILL_LABEL[q.skill]}
        </span>
        <span className="gold">
          <Icon name="star" /> {stars}
        </span>
      </div>
      <div className="round-progress" aria-label={`本轮第 ${index + 1} 题，共 5 题`}>
        {questions.map((_, i) => (
          <span key={i} className={i < index ? 'done' : i === index ? 'current' : ''}>
            {i < index ? '✓' : i + 1}
          </span>
        ))}
      </div>
      <div className="game-board">
        <div className="game-scene">
          <span className="guide-emoji">
            {q.subject === 'chinese' ? '🐦' : q.subject === 'math' ? '🐰' : '🐱'}
          </span>
          <p>{q.scene}</p>
        </div>
        <p className="eyebrow">任务 {index + 1} / 5</p>
        <h2 ref={heading} tabIndex={-1}>
          {q.title}
        </h2>
        <p className="game-prompt">{q.prompt}</p>
        {q.speech && (
          <>
            <button className="sound-button" onClick={listen}>
              <Icon name="sound" />
              听一听
            </button>
            {voiceNote && (
              <p className="voice-note" role="status">
                {voiceNote}
              </p>
            )}
          </>
        )}
        {q.skill === 'length' && (
          <div className="ruler-scene" aria-label={`木板起点 ${q.quantity}，终点 ${q.total}`}>
            <div
              className="wood"
              style={{
                width: `${((q.total! - q.quantity!) / 12) * 100}%`,
                marginLeft: `${(q.quantity! / 12) * 100}%`,
              }}
            >
              木板
            </div>
            <div className="ruler">
              {Array.from({ length: 13 }, (_, i) => (
                <span key={i} style={{ left: `${(i / 12) * 100}%` }}>
                  {i}
                </span>
              ))}
            </div>
          </div>
        )}
        {q.kind === 'choice' && (
          <div className={`choices ${q.skill === 'characters' ? 'character-choices' : ''}`}>
            {q.options.map((o) => (
              <button
                key={o.value}
                className={`choice ${answer === o.value ? 'selected' : ''}`}
                aria-pressed={answer === o.value}
                disabled={correct || busy}
                onClick={() => {
                  setAnswer(o.value);
                  setFeedback('');
                }}
              >
                {o.icon && (
                  <span className="choice-icon" aria-hidden="true">
                    {o.icon}
                  </span>
                )}
                <span>{o.label}</span>
                {answer === o.value && <Icon name="check" size={18} />}
              </button>
            ))}
          </div>
        )}
        {q.kind === 'order' && (
          <div className="train-game">
            <div className="train-track">
              <span aria-hidden="true">🚂</span>
              {selectedTiles.length === 0 && <span className="placeholder">词语车厢停在这里</span>}
              {selectedTiles.map((tile, i) => (
                <button
                  className="word-tile attached"
                  key={`${tile}-${i}`}
                  disabled={correct || busy}
                  aria-label={`移除词语 ${q.tiles![tile]}`}
                  onClick={() => setTiles((t) => t.filter((_, j) => i !== j))}
                >
                  {q.tiles![tile]} <span>×</span>
                </button>
              ))}
            </div>
            <div className="word-bank">
              {q.tiles!.map((word, i) => (
                <button
                  className="word-tile"
                  key={i}
                  disabled={selectedTiles.includes(i) || correct || busy}
                  onClick={() => {
                    setTiles((t) => [...t, i]);
                    setFeedback('');
                  }}
                >
                  {word}
                </button>
              ))}
            </div>
            <button className="text-button" disabled={correct || busy} onClick={() => setTiles([])}>
              重新排列
            </button>
          </div>
        )}
        {q.kind === 'shop' && (
          <div className="shop-game">
            <div className="shop-basket" aria-hidden="true">
              {q.skill === 'money' ? (
                <>
                  <span>🥖 × {q.quantity}</span>
                  <span className="price-tag">单价 {q.unitPrice} 元</span>
                  <span>💵 付款 {q.paid} 元</span>
                </>
              ) : (
                <>
                  <span>
                    {Array.from({ length: Math.min(q.quantity!, 16) }, () => '🍎').join(' ')}
                  </span>
                  <small>原来有 {q.quantity} 个苹果</small>
                </>
              )}
            </div>
            <label className="numeric-answer">
              {q.skill === 'money' ? '应该找回' : '现在共有'}
              <input
                type="number"
                inputMode="numeric"
                min="0"
                max="2000"
                aria-label={q.skill === 'money' ? '找回金额' : '苹果数量'}
                value={answer}
                disabled={correct || busy}
                onChange={(e) => {
                  setAnswer(e.target.value);
                  setFeedback('');
                }}
              />
              {q.skill === 'money' ? '元' : '个'}
            </label>
            <div className="number-controls">
              <button
                disabled={correct || busy || Number(answer) <= 0}
                onClick={() => setAnswer(String(Math.max(0, Number(answer || 0) - 1)))}
              >
                − 减一个
              </button>
              <button
                disabled={correct || busy || Number(answer) >= 2000}
                onClick={() => setAnswer(String(Number(answer || 0) + 1))}
              >
                ＋ 加一个
              </button>
            </div>
          </div>
        )}
        {q.kind === 'divide' && (
          <div className="divide-game">
            <div className="carrot-pool">
              🥕 还剩 <strong>{remaining}</strong> 根 <span>每次分一根</span>
            </div>
            <div className="rabbit-grid">
              {bins.map((n, i) => (
                <div className="rabbit" key={i}>
                  <span aria-hidden="true">🐰</span>
                  <strong>小兔 {i + 1}</strong>
                  <div className="carrots">{'🥕'.repeat(n) || '空盘子'}</div>
                  <small>已分到 {n} 根</small>
                  <div>
                    <button
                      disabled={correct || busy || n === 0}
                      aria-label={`从小兔 ${i + 1} 拿回一根`}
                      onClick={() => changeBin(i, -1)}
                    >
                      −
                    </button>
                    <button
                      disabled={correct || busy || remaining === 0}
                      aria-label={`给小兔 ${i + 1} 一根`}
                      onClick={() => changeBin(i, 1)}
                    >
                      ＋
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {hinted && <p className="hint-box">💡 {q.hint}</p>}
        {feedback && (
          <p role="status" className={`feedback ${correct ? 'correct' : ''}`}>
            {feedback}
          </p>
        )}
        <div className="game-actions">
          {!correct ? (
            <>
              <button className="text-button" disabled={busy} onClick={() => setHinted(true)}>
                给我一点提示
              </button>
              <button className="primary" disabled={busy} onClick={submit}>
                {busy ? '正在保存…' : '检查我的答案'}
                <Icon name="check" />
              </button>
            </>
          ) : (
            <button
              className="primary"
              onClick={() => (index === 4 ? onComplete(stars) : setIndex((i) => i + 1))}
            >
              {index === 4 ? '收获本轮星星' : '下一个任务'}
              <Icon name="arrow" />
            </button>
          )}
        </div>
      </div>
      <div
        className="keyboard-toolbar"
        role="toolbar"
        aria-label="输入操作"
        onPointerDown={(e) => e.preventDefault()}
      >
        <button className="secondary" type="button" onClick={finishInput}>
          完成输入
        </button>
        <button
          className="primary"
          type="button"
          disabled={busy || correct}
          onClick={() => void submit()}
        >
          检查答案
        </button>
      </div>
      <p className="gentle-note">不着急，慢慢想。用提示也能学到新知识。</p>
    </section>
  );
}
