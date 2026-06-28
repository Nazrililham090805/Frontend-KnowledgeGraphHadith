import user from '../Asset/user.png';
import users from '../Asset/users.png';

interface Props {
  totalNarrators: number;
  totalRelations: number;
}

export function StatCards({ totalNarrators, totalRelations }: Props) {
  const cards = [
    {
      label: 'Total Perawi',
      value: totalNarrators.toLocaleString(),
      iconUrl: user,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      border: 'border-emerald-200',
    },
    {
      label: 'Relasi Guru-Murid',
      value: totalRelations.toLocaleString(),
      iconUrl: users,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      border: 'border-blue-200',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 px-6 py-4 border-t border-gray-200 bg-white">
      {cards.map(({ label, value, iconUrl, color, bg, border }) => (
        <div key={label} className={`flex items-center gap-3 ${bg} border ${border} rounded-xl px-4 py-3`}>
          <div className={`w-10 h-10 rounded-xl ${bg} border ${border} flex items-center justify-center flex-shrink-0`}>
            <img src={iconUrl} alt={label} className="w-5 h-5 object-contain" />
          </div>
          <div className="min-w-0">
            <div className={`text-xl font-bold ${color} leading-tight`}>{value}</div>
            <div className="text-xs text-gray-500 mt-0.5 leading-tight">{label}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
