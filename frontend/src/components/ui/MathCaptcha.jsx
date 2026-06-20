import { useState, useEffect, useCallback } from 'react';
import { RefreshCw } from 'lucide-react';

export default function MathCaptcha({ onVerify }) {
  const [num1, setNum1] = useState(0);
  const [num2, setNum2] = useState(0);
  const [operator, setOperator] = useState('+');
  const [answer, setAnswer] = useState('');
  const [isVerified, setIsVerified] = useState(false);
  const [error, setError] = useState('');

  const generateCaptcha = useCallback(() => {
    const a = Math.floor(Math.random() * 20) + 1;
    const b = Math.floor(Math.random() * 10) + 1;
    const ops = ['+', '-'];
    const op = ops[Math.floor(Math.random() * ops.length)];
    setNum1(a);
    setNum2(b);
    setOperator(op);
    setAnswer('');
    setIsVerified(false);
    setError('');
    onVerify(false);
  }, [onVerify]);

  useEffect(() => {
    generateCaptcha();
  }, []);

  const correctAnswer = operator === '+' ? num1 + num2 : num1 - num2;

  const handleChange = (e) => {
    const val = e.target.value;
    setAnswer(val);
    setError('');

    if (val !== '' && parseInt(val) === correctAnswer) {
      setIsVerified(true);
      onVerify(true);
    } else {
      setIsVerified(false);
      onVerify(false);
    }
  };

  const handleBlur = () => {
    if (answer !== '' && parseInt(answer) !== correctAnswer) {
      setError('Incorrect answer. Try again.');
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-700">Security Verification</label>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 bg-slate-100 rounded-lg px-4 py-2.5 border border-slate-200 select-none">
          <span className="text-lg font-bold text-slate-800 tracking-wider font-mono">
            {num1} {operator} {num2} = ?
          </span>
        </div>
        <input
          type="number"
          value={answer}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder="Answer"
          className={`w-24 rounded-lg border px-3 py-2.5 text-center font-mono font-bold outline-none transition ${
            isVerified 
              ? 'border-emerald-400 bg-emerald-50 text-emerald-700' 
              : error 
                ? 'border-rose-400 bg-rose-50 text-rose-700'
                : 'border-slate-300 focus:border-primary-500'
          }`}
        />
        <button
          type="button"
          onClick={generateCaptcha}
          className="p-2.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
          title="Refresh CAPTCHA"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
        {isVerified && (
          <span className="text-emerald-600 text-sm font-medium">✓ Verified</span>
        )}
      </div>
      {error && <p className="text-xs text-rose-600">{error}</p>}
    </div>
  );
}
