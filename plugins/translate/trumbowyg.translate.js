(function ($) {
    'use strict';

    // Adds the language variables
    $.extend(true, $.trumbowyg, {
        langs: {
            // jshint camelcase:false
            en: {
                translate: 'Translations'
            },
            az: {
                translate: 'Tərcümələr'
            },
            by: {
                translate: 'Пераклады'
            },
            da: {
                translate: 'Oversættelser'
            },
            de: {
                translate: 'Übersetzungen'
            },
            et: {
                translate: 'Tõlked'
            },
            fr: {
                translate: 'Traductions'
            },
            hu: {
                translate: 'Fordítások'
            },
            ja: {
                translate: '翻訳'
            },
            ko: {
                translate: '번역'
            },
            nl: {
                translate: 'Vertalingen'
            },
            pt_br: {
                translate: 'Traduções'
            },
            ru: {
                translate: 'Переводы'
            },
            sl: {
                translate: 'Prevodi'
            },
            tr: {
                translate: 'Çeviriler'
            },
            zh_tw: {
                translate: '翻譯',
            },
            // jshint camelcase:true
        }
    });

    // Adds the extra button definition
    $.extend(true, $.trumbowyg, {
        plugins: {
            translate: {
                shouldInit: function (trumbowyg) {
                    return trumbowyg.o.plugins.hasOwnProperty('translations');
                },
                init: function (trumbowyg) {
                    trumbowyg.addBtnDef('translate', {
                        dropdown: translationSelector(trumbowyg),
                        hasIcon: false,
                        text: trumbowyg.lang.translate,
                        class: 'trumbowyg-translate-button',
                        fn: function () {
                            // Update active state when dropdown is opened
                            setTimeout(function() {
                                updateActiveTranslation(trumbowyg);
                            }, 0);
                        }
                    });

                    // Initialize hidden inputs for form submission
                    initializeHiddenInputs(trumbowyg);

                    // Update hidden input and translation data when content changes
                    trumbowyg.$c.on('tbwchange', function () {
                        var currentIndex = trumbowyg.o.plugins.currentTranslation;
                        if (currentIndex !== undefined && trumbowyg.o.plugins.translations[currentIndex]) {
                            // Save the current content to the translation object
                            trumbowyg.o.plugins.translations[currentIndex].html = trumbowyg.html();
                            // Update the hidden input
                            updateHiddenInput(trumbowyg, currentIndex);
                        }
                    });
                },
                destroy: function (trumbowyg) {
                    // Clean up hidden inputs on destroy
                    if (trumbowyg.$hiddenInputs) {
                        trumbowyg.$hiddenInputs.remove();
                    }
                }
            }
        }
    });

    // Creates the translation-selector dropdown.
    function translationSelector(trumbowyg) {
        var available = trumbowyg.o.plugins.translations;
        var translations = [];
        var selectedIndex = -1;

        // Find the selected translation or use first one
        $.each(available, function (index, translation) {
            if (translation.selected) {
                selectedIndex = index;
            }
        });

        // If no translation is marked as selected, use the first one
        if (selectedIndex === -1 && available.length > 0) {
            selectedIndex = 0;
        }

        $.each(available, function (index, translation) {
            trumbowyg.addBtnDef('translate_' + index, {
                fn: function () {
                    // Save current language content before switching
                    var currentIndex = trumbowyg.o.plugins.currentTranslation;
                    if (currentIndex !== undefined && available[currentIndex]) {
                        available[currentIndex].html = trumbowyg.html();
                        updateHiddenInput(trumbowyg, currentIndex);
                    }

                    // Store the new language selection BEFORE setting HTML
                    // This prevents the tbwchange event from saving to the wrong translation
                    trumbowyg.o.plugins.currentTranslation = index;

                    // Load the new language content (get fresh reference from available array)
                    trumbowyg.html(available[index].html);

                    // Update the hidden input for the new language
                    updateHiddenInput(trumbowyg, index);

                    // Update active state in dropdown
                    updateActiveTranslation(trumbowyg);

                    // Trigger a custom event for language change
                    trumbowyg.$c.trigger('tbw-translate-change', [translation.code, translation.name]);
                },
                hasIcon: false,
                title: translation.name + (translation.code ? ' (' + translation.code + ')' : ''),
                class: 'trumbowyg-translate-option'
            });
            translations.push('translate_' + index);
        });

        // Set initial content if editor is empty
        if (selectedIndex >= 0 && !trumbowyg.html().trim()) {
            setTimeout(function() {
                trumbowyg.html(available[selectedIndex].html);
                trumbowyg.o.plugins.currentTranslation = selectedIndex;
                updateActiveTranslation(trumbowyg);
            }, 0);
        } else if (selectedIndex >= 0) {
            // Set the current translation even if editor has content
            trumbowyg.o.plugins.currentTranslation = selectedIndex;
            setTimeout(function() {
                updateActiveTranslation(trumbowyg);
            }, 0);
        }

        return translations;
    }

    // Initialize hidden inputs for each translation
    function initializeHiddenInputs(trumbowyg) {
        var available = trumbowyg.o.plugins.translations;
        var baseName = trumbowyg.$ta.attr('name');

        // If no name attribute, try to get from ID or use 'content' as last resort
        if (!baseName) {
            baseName = trumbowyg.$ta.attr('id') || 'content';
        }

        // Store reference to hidden inputs container
        trumbowyg.$hiddenInputs = $('<div class="trumbowyg-translate-inputs"></div>');

        // Create hidden input for each translation with format: baseName[lang_code]
        $.each(available, function (index, translation) {
            var inputName = baseName + '[' + translation.code + ']';
            var $input = $('<textarea>', {
                name: inputName,
                'data-translation-code': translation.code,
                'data-translation-index': index,
                style: 'display:none;'
            }).val(translation.html || '');

            trumbowyg.$hiddenInputs.append($input);
        });

        // Insert hidden inputs after the original textarea
        trumbowyg.$ta.after(trumbowyg.$hiddenInputs);
    }

    // Update the hidden input for a specific translation
    function updateHiddenInput(trumbowyg, index) {
        // If no index provided, use current translation
        if (index === undefined) {
            index = trumbowyg.o.plugins.currentTranslation;
            if (index === undefined) {
                index = 0;
            }
        }

        var $input = trumbowyg.$hiddenInputs.find('[data-translation-index="' + index + '"]');

        if ($input.length) {
            // Get the HTML for this specific translation
            var htmlContent = trumbowyg.o.plugins.translations[index] ?
                              trumbowyg.o.plugins.translations[index].html :
                              '';
            $input.val(htmlContent);
        }
    }

    // Update the active state styling for the current translation
    function updateActiveTranslation(trumbowyg) {
        var currentIndex = trumbowyg.o.plugins.currentTranslation;
        if (currentIndex === undefined) {
            currentIndex = 0;
        }

        // Remove active class from all translation options
        trumbowyg.$box.find('.trumbowyg-dropdown button[class*="trumbowyg-translate_"]').removeClass('trumbowyg-dropdown-active');

        // Add active class to current translation
        trumbowyg.$box.find('.trumbowyg-dropdown .trumbowyg-translate_' + currentIndex + '-dropdown-button').addClass('trumbowyg-dropdown-active');
    }
})(jQuery);
