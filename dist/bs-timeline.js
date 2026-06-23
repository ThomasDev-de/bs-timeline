/*!
 * bsTimeline jQuery Plugin
 * Bootstrap 5 Infographic Timeline
 * Keine CSS-Datei, kein Style-Tag.
 * Bootstrap-Klassen + notwendige Inline-Styles.
 */
(function ($) {
    'use strict';

    const pluginName = 'bsTimeline';

    const defaults = {
        items: [],
        type: 'auto', // auto | year | date | datetime | time
        html: false,
        emptyText: 'Keine Timeline-Einträge vorhanden.',
        onItemClick: null
    };

    const bsTypes = [
        'primary',
        'secondary',
        'success',
        'danger',
        'warning',
        'info',
        'light',
        'dark'
    ];

    const bsColorVars = {
        primary: 'var(--bs-primary)',
        secondary: 'var(--bs-secondary)',
        success: 'var(--bs-success)',
        danger: 'var(--bs-danger)',
        warning: 'var(--bs-warning)',
        info: 'var(--bs-info)',
        light: 'var(--bs-light)',
        dark: 'var(--bs-dark)'
    };

    function escapeHtml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function getBsType(item) {
        return bsTypes.includes(item.type) ? item.type : 'primary';
    }

    function getColor(item) {
        return bsColorVars[getBsType(item)] || bsColorVars.primary;
    }

    function getDateType(value) {
        if (value instanceof Date && !isNaN(value.getTime())) {
            return 'datetime';
        }

        if (typeof value === 'number' && isFinite(value)) {
            return value >= 1000 && value <= 9999 ? 'year' : 'datetime';
        }

        if (typeof value !== 'string') {
            return null;
        }

        const raw = value.trim();

        if (!raw) {
            return null;
        }

        if (/^\d{4}$/.test(raw)) {
            return 'year';
        }

        if (/^\d{1,2}:\d{2}(?::\d{2})?$/.test(raw)) {
            return 'time';
        }

        if (
            /^\d{4}-\d{1,2}-\d{1,2}$/.test(raw) ||
            /^\d{1,2}\.\d{1,2}\.\d{2,4}$/.test(raw)
        ) {
            return 'date';
        }

        if (
            /^\d{4}-\d{1,2}-\d{1,2}[ T]\d{1,2}:\d{2}(?::\d{2})?$/.test(raw) ||
            /^\d{1,2}\.\d{1,2}\.\d{2,4}\s+\d{1,2}:\d{2}(?::\d{2})?$/.test(raw)
        ) {
            return 'datetime';
        }

        return null;
    }

    function detectType(items, requestedType) {
        if (requestedType && requestedType !== 'auto') {
            return requestedType;
        }

        for (let i = 0; i < items.length; i++) {
            const type = getDateType(items[i].date);

            if (type) {
                return type;
            }
        }

        return 'date';
    }

    function parseDate(value, type) {
        if (value instanceof Date && !isNaN(value.getTime())) {
            return value;
        }

        if (typeof value === 'number' && isFinite(value)) {
            if (type === 'year' || (value >= 1000 && value <= 9999)) {
                return new Date(value, 0, 1, 0, 0, 0, 0);
            }

            return new Date(value);
        }

        if (typeof value !== 'string') {
            return null;
        }

        const raw = value.trim();

        if (!raw) {
            return null;
        }

        if (/^\d{4}$/.test(raw)) {
            return new Date(parseInt(raw, 10), 0, 1, 0, 0, 0, 0);
        }

        const time = raw.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);

        if (time) {
            return new Date(
                1970,
                0,
                1,
                parseInt(time[1], 10),
                parseInt(time[2], 10),
                time[3] ? parseInt(time[3], 10) : 0,
                0
            );
        }

        const de = raw.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);

        if (de) {
            const year = de[3].length === 2
                ? 2000 + parseInt(de[3], 10)
                : parseInt(de[3], 10);

            return new Date(
                year,
                parseInt(de[2], 10) - 1,
                parseInt(de[1], 10),
                de[4] ? parseInt(de[4], 10) : 0,
                de[5] ? parseInt(de[5], 10) : 0,
                de[6] ? parseInt(de[6], 10) : 0,
                0
            );
        }

        const iso = new Date(raw.replace(' ', 'T'));

        if (!isNaN(iso.getTime())) {
            return iso;
        }

        return null;
    }

    function formatDate(date, type) {
        if (!(date instanceof Date) || isNaN(date.getTime())) {
            return '';
        }

        if (type === 'year') {
            return String(date.getFullYear());
        }

        if (type === 'time') {
            return date.toLocaleTimeString('de-DE', {
                hour: '2-digit',
                minute: '2-digit'
            });
        }

        if (type === 'datetime') {
            return date.toLocaleString('de-DE', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        }

        return date.toLocaleDateString('de-DE', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    }

    function validateItems(items, type) {
        const valid = [];

        items.forEach(function (item) {
            const itemType = getDateType(item.date);

            if (!itemType) {
                console.warn('bsTimeline: Ungültiges date-Format:', item);
                return;
            }

            if (itemType !== type) {
                console.warn('bsTimeline: Gemischte date-Formate. Erwartet:', type, 'gefunden:', itemType, item);
                return;
            }

            const parsed = parseDate(item.date, type);

            if (!parsed) {
                console.warn('bsTimeline: date konnte nicht gelesen werden:', item);
                return;
            }

            valid.push($.extend({}, item, {
                _date: parsed,
                _dateType: itemType
            }));
        });

        valid.sort(function (a, b) {
            return a._date.getTime() - b._date.getTime();
        });

        return valid;
    }

    function renderContent(item, options) {
        if (!item.content) {
            return '';
        }

        return item.html === true || options.html === true
            ? item.content
            : escapeHtml(item.content);
    }

    function renderEmpty(options) {
        return $('<div>', {
            class: 'alert alert-light border text-center',
            text: options.emptyText
        });
    }

    function renderIcon(item) {
        const color = getColor(item);

        const $outer = $('<div>', {
            class: 'rounded-circle bg-body shadow-sm d-flex align-items-center justify-content-center'
        }).css({
            width: '4.5rem',
            height: '4.5rem',
            border: '3px solid ' + color
        });

        $('<div>', {
            class: 'rounded-circle d-flex align-items-center justify-content-center'
        }).css({
            width: '3.35rem',
            height: '3.35rem',
            border: '2px solid ' + color,
            color: color,
            fontSize: '1.45rem',
            lineHeight: 1
        }).html(item.icon || item.badge || '').appendTo($outer);

        return $outer;
    }

    function renderCenterNode(item) {
        const color = getColor(item);

        const $node = $('<div>', {
            class: 'rounded-circle bg-body shadow d-flex align-items-center justify-content-center'
        }).css({
            width: '2.35rem',
            height: '2.35rem',
            border: '3px solid ' + color,
            zIndex: 5
        });

        $('<div>', {
            class: 'rounded-circle'
        }).css({
            width: '.85rem',
            height: '.85rem',
            backgroundColor: color
        }).appendTo($node);

        return $node;
    }

    function renderTextBlock(item, options, type, side) {
        const color = getColor(item);

        const $block = $('<div>', {
            class: side === 'left' ? 'text-lg-end' : 'text-lg-start'
        });

        $('<div>', {
            class: 'fw-bold lh-1 mb-1',
            text: item.dateLabel || formatDate(item._date, item._dateType)
        }).css({
            color: 'var(--bs-dark)',
            fontSize: '2rem',
            letterSpacing: '-.04em'
        }).appendTo($block);

        if (item.title) {
            $('<div>', {
                class: 'fw-bold mb-1',
                html: escapeHtml(item.title)
            }).css({
                color: color,
                fontSize: '1.05rem'
            }).appendTo($block);
        }

        if (item.badge) {
            $('<div>', {
                class: 'badge rounded-pill mb-2 text-bg-' + getBsType(item),
                text: item.badge
            }).appendTo($block);
        }

        if (item.content) {
            $('<div>', {
                class: 'small text-body-secondary',
                html: renderContent(item, options)
            }).css({
                maxWidth: '25rem',
                marginLeft: side === 'left' ? 'auto' : '0'
            }).appendTo($block);
        }

        if (item.footer) {
            $('<div>', {
                class: 'small text-muted mt-2',
                html: item.footerHtml === true ? item.footer : escapeHtml(item.footer)
            }).appendTo($block);
        }

        if (typeof options.onItemClick === 'function') {
            $block
                .css('cursor', 'pointer')
                .on('click', function (event) {
                    options.onItemClick.call(this, event, item);
                });
        }

        return $block;
    }

    function renderDesktopItem(item, options, type, index) {
        const side = index % 2 === 0 ? 'left' : 'right';
        const color = getColor(item);

        const $row = $('<div>', {
            class: 'row g-0 position-relative align-items-center d-none d-lg-flex'
        }).css({
            minHeight: '8.5rem'
        });

        const $leftIcon = $('<div>', {
            class: 'col-2 d-flex justify-content-center'
        }).appendTo($row);

        const $leftText = $('<div>', {
            class: 'col-3'
        }).appendTo($row);

        const $center = $('<div>', {
            class: 'col-2 d-flex justify-content-center position-relative'
        }).appendTo($row);

        const $rightText = $('<div>', {
            class: 'col-3'
        }).appendTo($row);

        const $rightIcon = $('<div>', {
            class: 'col-2 d-flex justify-content-center'
        }).appendTo($row);

        const $line = $('<div>', {
            class: 'position-absolute top-50 translate-middle-y'
        }).css({
            height: '3px',
            backgroundColor: color,
            zIndex: 1
        });

        const $endDot = $('<div>', {
            class: 'position-absolute rounded-circle bg-body'
        }).css({
            top: '50%',
            width: '.65rem',
            height: '.65rem',
            border: '3px solid ' + color,
            transform: 'translateY(-50%)',
            zIndex: 3
        });

        if (side === 'left') {
            $leftIcon.append(renderIcon(item));
            $leftText.append(renderTextBlock(item, options, type, side));

            $line.css({
                left: '0',
                right: '50%'
            }).appendTo($center);

            $endDot.css({
                left: '-.35rem'
            }).appendTo($center);
        } else {
            $rightText.append(renderTextBlock(item, options, type, side));
            $rightIcon.append(renderIcon(item));

            $line.css({
                left: '50%',
                right: '0'
            }).appendTo($center);

            $endDot.css({
                right: '-.35rem'
            }).appendTo($center);
        }

        $('<div>', {
            class: 'position-relative d-flex justify-content-center'
        }).css({
            zIndex: 4
        }).append(renderCenterNode(item)).appendTo($center);

        return $row;
    }

    function renderMobileItem(item, options, type) {
        const color = getColor(item);

        const $item = $('<div>', {
            class: 'position-relative ps-5 pb-4 d-lg-none'
        });

        $('<div>', {
            class: 'position-absolute top-0 bottom-0 rounded-pill'
        }).css({
            left: '1rem',
            width: '4px',
            backgroundColor: 'var(--bs-secondary-bg)'
        }).appendTo($item);

        $('<div>', {
            class: 'position-absolute'
        }).css({
            left: '-.12rem',
            top: '0',
            zIndex: 3
        }).append(renderCenterNode(item)).appendTo($item);

        $('<div>', {
            class: 'position-absolute'
        }).css({
            left: '2rem',
            top: '1.1rem',
            width: '2rem',
            height: '3px',
            backgroundColor: color
        }).appendTo($item);

        const $box = $('<div>', {
            class: 'rounded-4 border bg-body shadow-sm p-3'
        }).css({
            borderColor: color + ' !important'
        }).appendTo($item);

        $('<div>', {
            class: 'd-flex align-items-center gap-3 mb-2'
        })
            .append(renderIcon(item).css({
                width: '3.3rem',
                height: '3.3rem'
            }).find('div').css({
                width: '2.35rem',
                height: '2.35rem',
                fontSize: '1rem'
            }).end())
            .append(
                $('<div>')
                    .append(
                        $('<div>', {
                            class: 'fw-bold lh-1',
                            text: item.dateLabel || formatDate(item._date, item._dateType)
                        }).css({
                            fontSize: '1.65rem',
                            letterSpacing: '-.04em'
                        })
                    )
                    .append(
                        $('<div>', {
                            class: 'fw-bold',
                            html: escapeHtml(item.title || '')
                        }).css({
                            color: color
                        })
                    )
            )
            .appendTo($box);

        if (item.badge) {
            $('<div>', {
                class: 'badge rounded-pill mb-2 text-bg-' + getBsType(item),
                text: item.badge
            }).appendTo($box);
        }

        if (item.content) {
            $('<div>', {
                class: 'small text-body-secondary',
                html: renderContent(item, options)
            }).appendTo($box);
        }

        if (typeof options.onItemClick === 'function') {
            $box
                .css('cursor', 'pointer')
                .on('click', function (event) {
                    options.onItemClick.call(this, event, item);
                });
        }

        return $item;
    }

    function renderTimeline(items, options, type) {
        const $wrap = $('<div>', {
            class: 'bs-timeline position-relative py-4'
        }).css({
            maxWidth: '1120px',
            margin: '0 auto'
        });

        $('<div>', {
            class: 'position-absolute top-0 bottom-0 start-50 translate-middle-x rounded-pill d-none d-lg-block'
        }).css({
            width: '4px',
            backgroundColor: 'var(--bs-secondary)',
            opacity: '.55',
            zIndex: 0
        }).appendTo($wrap);

        items.forEach(function (item, index) {
            $wrap.append(renderDesktopItem(item, options, type, index));
            $wrap.append(renderMobileItem(item, options, type));
        });

        return $wrap;
    }

    function Plugin(element, options) {
        this.$element = $(element);
        this.options = $.extend(true, {}, defaults, options);
        this.init();
    }

    Plugin.prototype.init = function () {
        this.render();
    };

    Plugin.prototype.render = function () {
        const options = this.options;
        const rawItems = Array.isArray(options.items) ? options.items : [];
        const type = detectType(rawItems, options.type);
        const items = validateItems(rawItems, type);

        this.$element.empty();

        if (!items.length) {
            this.$element.append(renderEmpty(options));
            return;
        }

        this.$element.append(renderTimeline(items, options, type));
    };

    Plugin.prototype.update = function (items) {
        this.options.items = Array.isArray(items) ? items : [];
        this.render();
    };

    Plugin.prototype.add = function (item) {
        this.options.items.push(item);
        this.render();
    };

    Plugin.prototype.remove = function (index) {
        this.options.items.splice(index, 1);
        this.render();
    };

    Plugin.prototype.clear = function () {
        this.options.items = [];
        this.render();
    };

    Plugin.prototype.option = function (key, value) {
        if (typeof key === 'object') {
            this.options = $.extend(true, this.options, key);
            this.render();
            return;
        }

        if (value === undefined) {
            return this.options[key];
        }

        this.options[key] = value;
        this.render();
    };

    Plugin.prototype.destroy = function () {
        this.$element.empty();
        this.$element.removeData(pluginName);
    };

    $.fn.bsTimeline = function (option) {
        const args = Array.prototype.slice.call(arguments, 1);
        let returnValue = this;

        this.each(function () {
            const $this = $(this);
            let data = $this.data(pluginName);

            if (!data) {
                const options = typeof option === 'object' && option;
                data = new Plugin(this, options);
                $this.data(pluginName, data);
            }

            if (typeof option === 'string') {
                if (typeof data[option] === 'function') {
                    const methodReturn = data[option].apply(data, args);

                    if (methodReturn !== undefined) {
                        returnValue = methodReturn;
                        return false;
                    }
                } else {
                    $.error('Methode "' + option + '" existiert nicht in $.fn.bsTimeline');
                }
            }
        });

        return returnValue;
    };

    $.fn.bsTimeline.defaults = defaults;

})(jQuery);