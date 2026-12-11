/** 하나의 캐릭터 시트에서 상황에 맞는 오운을 보여줍니다. */
type OwunMood = 'hello' | 'plan' | 'rest' | 'celebrate';
const POSITION: Record<OwunMood, string> = {
  hello: '0% 0%', plan: '100% 0%', rest: '0% 100%', celebrate: '100% 100%',
};
export function OwunMascot({ size = 112, mood = 'hello' }: { size?: number; mood?: OwunMood }) {
  return <span className="owun-mascot" aria-hidden="true" style={{ width: size, height: size, backgroundImage: `url(${import.meta.env.BASE_URL}mascot/owun.png)`, backgroundSize: '200% 200%', backgroundPosition: POSITION[mood], backgroundRepeat: 'no-repeat' }} />;
}
