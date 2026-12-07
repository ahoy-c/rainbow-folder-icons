# Публикация в Marketplace

Пошаговая инструкция. Выполняется **один раз**, дальше — только обновления версии.

## 0. Что уже готово

- [x] Код расширения
- [x] `icon.png` 128×128
- [x] Скриншоты в `images/`
- [x] README на английском
- [x] LICENSE (MIT + указание Material Icon Theme)
- [x] `package.json` с полями `icon`, `galleryBanner`, `repository`, `keywords`, `categories`
- [x] Пакет собирается через `vsce package`

## 1. Аккаунт и publisher

1. Открой <https://dev.azure.com> и войди под аккаунтом Microsoft (тот же, что для GitHub, если есть).
2. Создай организацию, если её нет (имя любое, например `lvanr`).

3. Открой <https://marketplace.visualstudio.com/manage>.
4. **Create publisher**:

| Поле | Значение |
| --- | --- |
| ID | `lvanr` (латиница, без пробелов — попадёт в URL) |
| Name | `lvanr` или своё имя |

5. Запомни **Publisher ID** — его надо вписать в `package.json`:

```json
"publisher": "lvanr"
```

## 2. Personal Access Token (PAT)

1. Открой <https://dev.azure.com> → иконка профиля → **Personal access tokens** → **New Token**.
2. Настройки:

| Параметр | Значение |
| --- | --- |
| Name | `vsce` |
| Organization | **All accessible organizations** (важно!) |
| Expiration | 90 дней или больше |
| Scopes | **Custom defined** → показать все → **Marketplace** → **Manage** ✅ |

3. Скопируй токен сразу — второй раз он не покажется.

## 3. Публикация

```powershell
cd "C:\Users\lvanr\OneDrive\Документы\Проект по умолчанию\rainbow-folder-icons"

# один раз: установить vsce глобально
npm i -g @vscode/vsce

# войти (вставит токен)
vsce login lvanr

# опубликовать
vsce publish
```

Если `vsce login` не сработал — можно передать токен напрямую:

```powershell
vsce publish -p <ТОКЕН>
```

## 4. Обновление версии

```powershell
vsce publish patch   # 1.0.0 -> 1.0.1
vsce publish minor   # 1.0.0 -> 1.1.0
vsce publish major   # 1.0.0 -> 2.0.0
```

`vsce` сам поднимет версию в `package.json`, соберёт и загрузит.

## 5. Проверка

После публикации расширение доступно по адресу:

```
https://marketplace.visualstudio.com/items?itemName=lvanr.rainbow-folder-icons
```

Появляется в поиске VS Code в течение ~5 минут.

## Возможные проблемы

| Ошибка | Причина | Решение |
| --- | --- | --- |
| `ERROR Couldn't detect the repository` | нет поля `repository` | уже добавлено; либо флаг `--allow-missing-repository` |
| `ERROR Missing publisher name` | нет `publisher` в `package.json` | вписать ID из шага 1 |
| `401 Unauthorized` | токен без scope **Marketplace: Manage** | создать новый токен |
| `403 Forbidden` | токен для одной организации вместо **All accessible** | пересоздать токен |
| `Extension already exists` | версия не поднята | `vsce publish patch` |

## Что НЕ надо делать

- Не коммить PAT в репозиторий.
- Не публиковать с `publisher: "local"` — Marketplace отклонит.
- Не забывать про `LICENSE.txt` с указанием Material Icon Theme — это требование MIT.
