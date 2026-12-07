# Публикация в Marketplace

## Статус: опубликовано

- Страница: <https://marketplace.visualstudio.com/items?itemName=ahoy-c.rainbow-folder-icons>
- Publisher: `ahoy-c` (Ahoy)
- Версия: 1.0.0
- Способ: Trusted Publishing (OIDC) через GitHub Actions, без PAT

## Как это было настроено (уже сделано)

1. Publisher `ahoy-c` создан на <https://marketplace.visualstudio.com/manage>.
2. Trusted Publishing policy **Release workflow**:
   - Repository owner: `ahoy-c`
   - Repository: `rainbow-folder-icons`
   - Workflow: `publish.yml`
   - Environment: пусто
3. Workflow `.github/workflows/publish.yml` публикует через `vsce publish --oidc`.

> PAT не используется: глобальные Personal Access Tokens в Azure DevOps отключены
> с 1 декабря 2026. OIDC-токен живёт 15 минут и не хранится нигде.

## Как выпустить новую версию

```powershell
cd "C:\Users\lvanr\OneDrive\Документы\Проект по умолчанию\rainbow-folder-icons"

# 1. Поднять версию (patch = исправление, minor = новая функция)
npm version patch --no-git-tag-version

# 2. Закоммитить
git add -A
git commit -m "Release 1.0.1"

# 3. Поставить тег и запушить
git tag v1.0.1
git push origin main --tags
```

Тег `v*` запускает workflow: он выставит версию из тега, соберёт пакет
и опубликует. Проверить: <https://github.com/ahoy-c/rainbow-folder-icons/actions>

Через 5–10 минут версия появится в Marketplace и начнёт раскатываться
пользователям автоматически.

## Ручной запуск

**Actions → Publish to Visual Studio Marketplace → Run workflow.**
Публикует текущую версию из `package.json` (без поднятия).

Если версия уже существует, шаг Publish завершится успешно благодаря
`--skip-duplicate` — повторный запуск ничего не сломает.

## Проверка после публикации

```powershell
# страница
start https://marketplace.visualstudio.com/items?itemName=ahoy-c.rainbow-folder-icons

# установка с нуля
code --install-extension ahoy-c.rainbow-folder-icons
```

## Возможные проблемы

| Ошибка | Причина | Решение |
| --- | --- | --- |
| `already exists` | версия не поднята | `npm version patch` перед тегом |
| `Unable to exchange OIDC token` | policy не совпадает с repo/workflow | перепроверить Trusted Publishing |
| `403` | нет `permissions: id-token: write` | уже прописано в `publish.yml` |
| `Missing publisher name` | нет `publisher` | в `package.json` стоит `ahoy-c` |
| `Extension name already exists` | имя занято другим издателем | менять `name` в `package.json` |

## Правила, которые нельзя нарушать

- `publisher` в `package.json` должен совпадать с ID publisher'а (`ahoy-c`).
- Версия в теге и в пакете должна совпадать: тег `v1.2.3` → версия `1.2.3`.
- `LICENSE.txt` с указанием Material Icon Theme обязателен (лицензия MIT).
- Иконка — PNG, не SVG. Marketplace отклоняет SVG-иконки.
- Не больше 30 keywords в `package.json`.
