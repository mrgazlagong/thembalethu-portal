import { useEffect, useState } from 'react';
import { CheckCircle2, Lock } from 'lucide-react';
import { supabase, Plan } from '@/lib/supabase';

export default function PlansPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    supabase
      .from('plans')
      .select('*')
      .order('monthly_price')
      .then(({ data, error }) => {
        if (error) setError('Could not load plans.');
        else setPlans(data);
      });
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl text-white">Plans</h2>
        <p className="text-sm text-gray-400 mt-1">
          All plans include 6 Months Waiting Period + 1 Month Cross Over Period.
        </p>
      </div>

      {error && <div className="gold-card p-6 text-sm text-red-400">{error}</div>}

      <div className="grid md:grid-cols-2 gap-4">
        {plans.map((plan) => (
          <div key={plan.id} className="gold-card p-5">
            <div className="flex items-baseline justify-between">
              <p className="font-display text-xl text-white">{plan.name}</p>
              <p className="text-gold font-semibold text-lg">R{Number(plan.monthly_price)}/month</p>
            </div>
            <ul className="mt-4 space-y-2">
              {plan.benefits.map((b) => (
                <li key={b} className="flex items-start gap-2 text-sm text-gray-300">
                  <CheckCircle2 className="w-4 h-4 text-gold mt-0.5 shrink-0" /> {b}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[11px] text-gray-500 border-t border-gold/15 pt-3">
              {plan.waiting_period} · {plan.cross_over_period}
            </p>
          </div>
        ))}
      </div>

      <div className="gold-card p-5 flex items-start gap-3">
        <Lock className="w-4 h-4 text-gold mt-0.5 shrink-0" />
        <p className="text-xs text-gray-400">
          Plans are fixed by the company and cannot be edited.
        </p>
      </div>
    </div>
  );
}
