import React, { useRef, useState } from 'react';
import { X, Gift, Heart, Ticket, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import RewardHistory from './RewardHistory.jsx';

export default function RewardsModal({ isOpen, onClose, points, rewards, onClaimReward }) {
  const [busy, setBusy] = useState('');
  const [latestTicket, setLatestTicket] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const requests = useRef(new Map());
  const inFlight = useRef(false);
  if (!isOpen) return null;

  const handleClaim = async (reward) => {
    if (inFlight.current || points < reward.pointsRequired) return;
    inFlight.current = true;
    setBusy(reward.id); setError(''); setMessage('');
    if (!requests.current.has(reward.id)) requests.current.set(reward.id, crypto.randomUUID());
    try {
      const { claim } = await onClaimReward(reward.id, requests.current.get(reward.id));
      requests.current.delete(reward.id);
      setLatestTicket(claim);
      confetti({ particleCount: 100, spread: 85 });
      setMessage(claim.emailStatus === 'sent' ? `مبروك! طلعتلك تذكرة «${claim.title}» واتبعتت على إيميلك ونسخة لطارق 🎟️💌` : 'مبروك! تذكرتك اتحفظت والنقاط اتخصمت. تأكيد البريد لسه ما اتبعتش؛ تقدري تعيدي إرساله من سجل التذاكر.');
    } catch (error) {
      if (error.status && error.status < 500) requests.current.delete(reward.id);
      setError(error.message);
    } finally {
      setBusy(''); inFlight.current = false;
    }
  };

  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fadeIn">
      <div role="dialog" aria-modal="true" aria-label="متجر المكافآت" className="modal-panel glass-card bg-white/95 rounded-3xl max-w-2xl w-full p-6 sm:p-8 border border-pink-200 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        
        {/* Close button */}
        <button
          onClick={onClose}
          aria-label="إغلاق النافذة"
          className="modal-close absolute top-4 left-4 p-2 rounded-full bg-pink-50 hover:bg-pink-100 text-slate-400 hover:text-pink-600 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex p-3 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 text-white mb-2 shadow-md shadow-pink-200">
            <Gift className="w-6 h-6" />
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-slate-800">
            متجر مكافآتي ليكي يا روح قلبي 🎁❤️
          </h3>
          <p className="text-xs text-rose-500 font-medium mt-0.5">
            كل ما تذاكري وتحلي وتجمعي قلوب، بتصرفيها في تذاكر هدايا وخروجات حقيقية هنفذهالك من عيوني!
          </p>

          <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-pink-50 border border-pink-200 text-pink-700 font-bold text-sm">
            <Heart className="w-4 h-4 fill-pink-500 text-pink-500 animate-pulse" />
            <span>رصيدك الحالي: {points} نقطة حب</span>
          </div>
        </div>

        <p className="text-xs text-slate-500 mb-4 leading-relaxed">
          إجابة مراجعة صحيحة: ٢٠ نقطة • تدريب امتحان: ١٠ • كل إجابة صحيحة في الامتحان: ١٥ • إتقان كارت: ١٥ • جلسة تركيز: ٢٥.
          الرصيد بيتجدد كل ٨ ساعات، و<strong>تقدري تشتري نفس الهدية أكتر من مرة</strong> مادام معاكي النقط وهيطلعلك بيها تذكرة هدية رسمية 🎟️✨
        </p>

        {/* Instant VIP Gift Ticket after claiming */}
        {latestTicket && (
          <div className="mb-5 rounded-3xl border-2 border-pink-300 bg-white shadow-lg overflow-hidden animate-fadeIn">
            <div className="bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 text-white px-5 py-4 text-center space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/20 text-xs font-bold">
                <Ticket className="w-3.5 h-3.5" />
                <span>تذكرة هدية رسمية • VIP GIFT TICKET</span>
              </div>
              <h4 className="text-base sm:text-lg font-black">{latestTicket.title}</h4>
              <p className="text-xs text-pink-100">{latestTicket.description}</p>
            </div>
            <div className="px-5 py-3 border-t-2 border-dashed border-pink-200 bg-pink-50/60 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-pink-700" dir="ltr">
                #{latestTicket.ticketCode || `SH-${String(latestTicket.id || '').slice(0, 8).toUpperCase()}`}
              </span>
              <span className="font-bold text-slate-700">
                خُصم {latestTicket.cost} نقطة • المتبقي: {latestTicket.pointsAfter} نقطة
              </span>
              <span className="font-bold text-emerald-700">
                صالحة للتنفيذ من طارق 💍
              </span>
            </div>
          </div>
        )}

        {message && <p role="status" className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 mb-4 text-sm text-emerald-800">{message}</p>}
        {error && <p role="alert" className="rounded-xl bg-rose-50 border border-rose-200 p-3 mb-4 text-sm text-rose-800">{error}</p>}

        {/* Rewards List */}
        <div className="space-y-3.5">
          {rewards.map((reward) => {
            const canAfford = points >= reward.pointsRequired;
            const timesClaimed = Number(reward.claimCount) || (reward.claimed ? 1 : 0);

            return (
              <div
                key={reward.id}
                className={`p-4 sm:p-5 rounded-2xl border transition-all flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 ${
                  canAfford
                    ? 'bg-gradient-to-r from-pink-50/90 to-rose-50/70 border-pink-300 shadow-2xs hover:shadow-xs'
                    : 'bg-white border-pink-100 opacity-85'
                }`}
              >
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h4 className="text-sm sm:text-base font-bold text-slate-800">
                      {reward.title}
                    </h4>
                    {timesClaimed > 0 && (
                      <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-md font-bold">
                        استلمتيها {timesClaimed === 1 ? 'مرة' : `${timesClaimed} مرات`} ✓
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed mb-2">
                    {reward.description}
                  </p>
                  <span className="text-xs font-bold text-pink-600 flex items-center gap-1">
                    <Heart className="w-3.5 h-3.5 fill-pink-500 text-pink-500" />
                    <span>مطلوب: {reward.pointsRequired} نقطة</span>
                  </span>
                </div>

                <div className="self-end sm:shrink-0">
                  <button
                    onClick={() => handleClaim(reward)}
                    disabled={!canAfford || Boolean(busy)}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 ${
                      canAfford
                        ? 'bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white shadow-sm shadow-pink-200 hover:scale-105 cursor-pointer'
                        : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                    }`}
                  >
                    {busy === reward.id ? (
                      <span>جاري إصدار التذكرة…</span>
                    ) : canAfford ? (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{timesClaimed > 0 ? 'اصرفي تذكرة تانية 🎟️' : 'احصلي على التذكرة 🎟️'}</span>
                      </>
                    ) : (
                      <span>ناقصك {reward.pointsRequired - points} نقطة</span>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <RewardHistory />
        {/* Footer note */}
        <div className="mt-6 text-center text-xs text-slate-400 font-medium">
          كل هدية بتتحول لتذكرة رسمية بتوصل لإيميلك ونسخة لطارق لترتيب تنفيذها فوراً ❤️🎟️
        </div>
      </div>
    </div>
  );
}
