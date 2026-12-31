import DiceTile from "@/components/DiceTile";
import { MAX_DICE, type Pool, poolSize, type Sides } from "@/lib/dice";

type Props = {
  dice: readonly Sides[];
  pool: Pool;
  onAdd: (sides: Sides) => void;
  onRemove: (sides: Sides) => void;
};

const DiceGrid = ({ dice, pool, onAdd, onRemove }: Props) => {
  const isFull = poolSize(pool) >= MAX_DICE;

  return (
    <div className="dice">
      {dice.map((sides) => (
        <DiceTile
          key={sides}
          sides={sides}
          count={pool[sides] ?? 0}
          isFull={isFull}
          onAdd={onAdd}
          onRemove={onRemove}
        />
      ))}
    </div>
  );
};

export default DiceGrid;
