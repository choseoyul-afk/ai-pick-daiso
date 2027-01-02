# AI 추천템, 다이소에도 있을까?

AI가 추천한 화장품을 결제하기 직전, 가격 때문에 망설이는 사람이 비슷한 다이소 제품을 찾아보는 웹 서비스입니다. AI가 그 제품을 꼽은 이유(성분)가 다이소 제품에도 있는지 확인합니다. 제품 이름을 검색하거나 종류를 고르면 결과가 바뀌고, 결과에서 바로 다이소몰 제품 화면으로 가거나, 찜하거나, 품번이 적힌 매장 메모를 직원에게 보여줄 수 있습니다.

- **써 보기:** https://ai-pick-daiso.netlify.app
- **시연 영상 (36초):** https://www.youtube.com/shorts/4OqhVF_ji2U
- **데이터 출처:** [GenRank.com](https://www.genrank.com/ko-kr) (개발·영상 공모전 2027 개발 부문 출품작)

## 바로 확인할 주소

| 화면 | 주소 |
|---|---|
| 첫 화면, 전체 제품 | [/](https://ai-pick-daiso.netlify.app/), [/all/](https://ai-pick-daiso.netlify.app/all/) |
| 종류 6개 | [/cream/](https://ai-pick-daiso.netlify.app/cream/), [/serum/](https://ai-pick-daiso.netlify.app/serum/), [/toner/](https://ai-pick-daiso.netlify.app/toner/), [/lip/](https://ai-pick-daiso.netlify.app/lip/), [/base/](https://ai-pick-daiso.netlify.app/base/), [/eye/](https://ai-pick-daiso.netlify.app/eye/) |
| 제품 59개 중 3개 | [/aestura/](https://ai-pick-daiso.netlify.app/aestura/) 에스트라 크림, [/goodal/](https://ai-pick-daiso.netlify.app/goodal/) 구달 세럼, [/curlfix/](https://ai-pick-daiso.netlify.app/curlfix/) 에뛰드 마스카라 |
| AI 분석, AI가 놓친 제품 | [/ai/](https://ai-pick-daiso.netlify.app/ai/), [/missed/](https://ai-pick-daiso.netlify.app/missed/) |
| 검색엔진용 | [sitemap.xml](https://ai-pick-daiso.netlify.app/sitemap.xml), [robots.txt](https://ai-pick-daiso.netlify.app/robots.txt) |

## 실행 방법

Node.js 20 이상이면 됩니다. 외부 패키지와 API 키 없이 돌아갑니다.

```bash
git clone https://github.com/choseoyul-afk/ai-pick-daiso && cd ai-pick-daiso
npm test                                  # 데이터와 판정 검사 39개
npm run build                             # dist/ 에 화면 71개 만들기
python3 -m http.server 3000 -d dist       # http://localhost:3000 에서 보기
```

GenRank 데이터를 새로 받을 때만 저장소 Secrets에 `GENRANK_API_KEY`를 넣고 Actions에서 `genrank.yml`을 실행합니다.

## 쓴 GenRank.com API

| 경로 | 쓰는 곳 |
|---|---|
| `/categories/{key}/rankings` | 비교할 TOP 10, 지난주와 달라진 순위, 찜 |
| `/categories/{key}/questions` | 답변을 받을 질문 33개 |
| `/questions/{slug}/results` | AI 6곳의 답변 792개(4주): 추천 이유, 다이소 제품 찾기 |

순위와 답변을 직접 모은 전성분, 가격과 합쳐 판정합니다. 데이터 옆마다 GenRank 원본 링크와 측정 주를 적습니다.

## 화면마다 따로 열리는 주소

제품 59개, 종류 6개, 분석과 찜 등 모두 71개 화면에 각각 주소가 있고, 직접 열어도 그대로 보입니다. 검색 결과도 [/all/?q=레티놀](https://ai-pick-daiso.netlify.app/all/?q=%EB%A0%88%ED%8B%B0%EB%86%80)처럼 주소로 바로 열립니다. [`scripts/build.mjs`](scripts/build.mjs)가 주소마다 HTML 파일을 만들고, 제목, 설명, 공유 그림, canonical을 그 내용에 맞게 넣습니다. `npm test`가 제품 59개의 주소와 이 네 가지를 모두 확인합니다.

| 주소 | 제목 | 설명 | 공유 그림 |
|---|---|---|---|
| [/cream/](https://ai-pick-daiso.netlify.app/cream/) | AI가 추천한 크림과 다이소 제품 비교 | AI가 추천한 크림 10개 중 5개를 비교할 다이소 제품과 이어 봤어요. | [cream.png](https://ai-pick-daiso.netlify.app/og/cream.png) |
| [/aestura/](https://ai-pick-daiso.netlify.app/aestura/) | 에스트라 아토베리어365 크림, 다이소에도 있을까? | AI 추천 1위 에스트라 아토베리어365 크림, 다이소 VT 피디알엔 광채 크림과 비교했어요. | [aestura.png](https://ai-pick-daiso.netlify.app/og/aestura.png) |

## 디자인

매장이나 쇼핑 앱에서 휴대폰으로 잠깐 보는 상황에 맞췄습니다. 아래는 실제 휴대폰 화면(폭 390px)입니다.

**첫 화면과 검색:** 제품이나 성분 이름을 넣으면 비교 결과만 모아 봅니다.

![휴대폰 첫 화면과 검색 결과. 검색창 바로 아래에 33,000원 크림과 5,000원 다이소 크림의 비교가 보인다](docs/screen-1.png)

**제품 상세와 성분 비교:** 가격 차이를 보고, 성분표 두 장에서 같은 성분을 확인한 뒤 다이소몰로 갑니다.

![휴대폰 상세 화면. 가격, 차이, 다이소몰 버튼 순서이고, 성분표 두 장에서 같은 성분을 같은 줄에 맞춰 초록으로 칠했다](docs/screen-2.png)

**AI 분석:** 같은 질문에 AI마다 무엇을 추천했는지, 무엇을 보고 고르는지 견줍니다.

![휴대폰 AI 분석 화면. 같은 질문에 대한 AI 6곳의 답과, 가격과 후기를 말한 비율을 그린 취향 지도](docs/screen-3.png)

**매장 메모:** 제품 이름, 가격, 품번을 크게 띄워 직원에게 보여줍니다.

![매장 메모를 누르면 제품 이름, 가격, 다이소 품번이 적힌 메모지가 크게 뜬다](docs/press-3.png)

휴대폰 배치를 정하는 꾸밈 코드입니다([`src/style.css`](src/style.css)에서 일부).

```css
h1 { font-size: clamp(32px,8.8vw,48px) }               /* 화면 폭에 맞춰 커지는 제목 */
.find input { height: 54px; font-size: 16px }          /* 누를 때 화면이 확대되지 않는 글자 크기 */
.cats { display: flex; overflow-x: auto }              /* 종류 6개는 한 줄로 두고 옆으로 밀기 */
.ev { display: grid; grid-template-columns: 1fr 1fr }  /* 두 제품은 좁은 화면에서도 나란히 */
.act a { min-height: 48px }                            /* 한 손으로 누르기 쉬운 버튼 */
```

- **색:** 초록은 성분표에서 확인한 것, 빨강은 다이소 제품과 그 가격에만 씁니다. 그라데이션과 장식 사진은 쓰지 않습니다.
- **넓은 화면:** 칸을 나누지 않고 한 줄 그대로 폭만 넓힙니다.

[바꿔 온 과정과 다른 화면](docs/DETAILS.md#5-디자인과-만듦새)

## 데이터에서 찾은 것 (12월 27일 주까지)

- AI 추천템 59개 중 **성분 확인 15개, AI 답변에서 발견 17개, 참고만 8개, 못 찾음 19개**
- 다이소 제품이 나온 질문 16개 중 **10개는 Claude만** 말했습니다.
- AI가 말한 성분 74개 중 **70개가 전성분표에 있었습니다.**
- 아이 메이크업은 4.2배 비싸 보이지만 **같은 양으로는 1.3배**입니다.
- 성분 기준을 넘었는데 답변 792개에 없던 다이소 제품이 **7개**입니다.

[세는 방법과 근거](docs/DETAILS.md#1-독창성), [판정 기준](docs/DETAILS.md#4-핵심-기능)

## 오류와 빈 결과

- **느린 응답, 오류, 인터넷 끊김:** "찾는 중"을 보여주고, 8초가 지나거나 실패하면 이유와 "다시 시도" 버튼을 보여줍니다.
- **빈 결과, 없는 주소:** 맞는 제품이 없다고 알리고 "조건 지우기"를, 없는 주소에는 "처음으로 가기"를 보여줍니다.
- **GenRank API 오류:** 화면은 미리 만든 파일이라 API가 멈춰도 열립니다. [`weekly.yml`](.github/workflows/weekly.yml)이 월·목요일에 새 순위를 받고, 세 번까지 시도해도 안 되거나 순위가 온전하지 않으면 지난 자료를 그대로 둡니다. 2주 넘게 오래되면 화면에 알립니다.
- **API 키:** GitHub Secrets에서만 읽고, 오류 기록에서도 가립니다.

갱신 실패 여섯 가지와 키 가리기는 `npm test`가 가짜 응답으로 확인합니다.

## 한계

성분이 같아도 함량과 효과까지 같다는 뜻은 아닙니다. 색조는 색을 비교하지 못했습니다. 가격과 전성분은 12월 30\~31일에 확인했고, 답변은 Claude로 읽고 정리한 뒤 원문과 대조했습니다.

## 만든 방법과 라이선스

주제, 대상, 화면 구성, 판정 기준은 사람이 정하고, 코드와 조사는 Claude로 했습니다. 코드는 [MIT 라이선스](LICENSE)이며, `data/`의 순위와 AI 답변 인용은 GenRank.com이 출처라 포함되지 않습니다.
