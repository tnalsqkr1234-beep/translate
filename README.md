# 상세 번역 작업장 (Vercel)

## 올리는 방법 (5분)
1. 이 폴더를 GitHub 새 저장소에 올립니다 (폴더 안 파일 그대로).
2. vercel.com → Add New → Project → 그 저장소 선택 → Deploy
3. Project → Settings → Environment Variables 에 2개 추가 후 Redeploy
   - ANTHROPIC_API_KEY = Claude API 키 (console.anthropic.com 에서 발급)
   - APP_PASSWORD      = 사내에서 쓸 접속 코드 (직접 정함)
4. 배포 주소로 접속 → 접속 코드 입력 → 사용

(CLI: 이 폴더에서 `npx vercel --prod`)

## 참고
- API 키는 서버에만 있고 화면에는 노출되지 않습니다.
- 모델 변경: 환경변수 MODEL_DEFAULT / MODEL_COMPLEX / MODEL_QUICK
- HTML 탭: 주소를 넣으면 서버가 페이지와 이미지를 대신 가져옵니다 (파일당 4MB 한도).
