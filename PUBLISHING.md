# Публикация в Marketplace

Пошаговая инструкция. Выполняется **один раз**, дальше — только теги версий.

> **Важно (декабрь 2026):** глобальные Personal Access Tokens в Azure DevOps отключены
> с 1 декабря 2026. Публикация теперь идёт через **Trusted Publishing** (OpenID Connect)
> из GitHub Actions. Токен не нужен вообще — и это лучше, его нечего терять.

## 0. Что уже готово

- [x] Код расширения
- [x] `icon.png` 128×128
- [x] Скриншоты в `images/`
- [x] README на английском
- [x] `LICENSE.txt` (MIT + указание Material Icon Theme)
- [x] `package.json`: `publisher: "ahoy-c"`, `icon`, `galleryBanner`, `repository`, `keywords`
- [x] GitHub-репозиторий: <https://github.com/ahoy-c/rainbow-folder-icons>
- [x] Workflow `.github/workflows/publish.yml` (Trusted Publishing, без PAT)
- [x] `.vsix` собирается через `vsce package`

## 1. Создать publisher (один раз, в браузере)

1. Открой <https://marketplace.visualstudio.com/manage>
2. Войди под аккаунтом Microsoft.
3. **Create publisher**:

| Поле | Значение |
| --- | --- |
| ID | `ahoy-c` (совпадает с `publisher` в `package.json` — менять нельзя после создания) |
| Name | `ahoy-c` или своё имя |

## 2. Создать Trusted Publishing policy (один раз, в браузере)

Это то, что заменяет токен.

1. На той же странице открой publisher **ahoy-c**.
2. Вкладка **Trusted Publishing** → **Create**:

| Поле | Значение |
| --- | --- |
| Policy name | `Release workflow` |
| Repository owner | `ahoy-c` |
| Repository | `rainbow-folder-icons` |
| Workflow | `publish.yml` |
| Environment | *(оставить пустым)* |

3. **Create**.

## 3. Публикация

```powershell
cd "C:\Users\lvanr\OneDrive\Документы\Проект по умолчанию\rainbow-folder-icons"

# поднять версию и создать тег
npm version patch --no-git-tag-version
git add -A
git commit -m "Release 1.0.1"
git tag v1.0.1
git push origin main --tags
```

Пуш тега `v*` запускает workflow: он собирает пакет и публикует через OIDC.
Артефакт `.vsix` остаётся в разделе **Actions → run → Artifacts**.

Ручной запуск без тега: **Actions → Publish to Visual Studio Marketplace → Run workflow**.

## 4. Проверка

```
https://marketplace.visualstudio.com/items?itemName=ahoy-c.rainbow-folder-icons
```

Появляется в поиске VS Code в течение ~5–10 минут.

## 5. Локальная публикация без CI (если очень надо)

PAT-путь официально закрыт. Если CI недоступен, остаётся ручная загрузка `.vsix`:

1. <https://marketplace.visualstudio.com/manage> → publisher → **New extension**
2. Перетащить `rainbow-folder-icons-1.0.0.vsix`
3. **Upload**

Обновления версий — так же вручную, либо всё-таки настроить workflow (рекомендую).

## Возможные проблемы

| Ошибка | Причина | Решение |
| --- | --- | --- |
| `ERROR Couldn't detect the repository` | нет `repository` в `package.json` | уже добавлено; либо `--allow-missing-repository` |
| `ERROR Missing publisher name` | нет `publisher` | вписать `ahoy-c` |
| `The extension 'name' already exists` | имя занято другим publisher'ом | сменить `name` в `package.json` |
| Workflow: `Unable to exchange OIDC token` | policy не создана или не совпадает workflow/repo | перепроверить шаг 2 |
| Workflow: `403` | `permissions: id-token: write` отсутствует | уже прописано в `publish.yml` |

## Что НЕ надо делать

- Не коммить никакие токены — они больше не нужны.
- Не публиковать с `publisher: "local"` — Marketplace отклонит.
- Не удалять `LICENSE.txt` с указанием Material Icon Theme — это требование MIT.
