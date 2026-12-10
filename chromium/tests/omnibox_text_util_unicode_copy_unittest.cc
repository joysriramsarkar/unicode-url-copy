// Proposed regression tests for Unicode URL Copy — NOT compiled, NOT part of
// any Chromium checkout. Append these TEST_F bodies to the existing
// OmniboxTextUtilTest fixture in
// components/omnibox/browser/omnibox_text_util_unittest.cc (whose includes
// already provide base/strings/utf_string_conversions.h and the fixture).
// They use the patched signature:
//
//   omnibox::AdjustTextForCopy(
//       sel_min, is_complete_url_copy, &result, has_user_modified_text,
//       is_keyword_selected, current_popup_match, navigation_entry_url,
//       autocomplete_classifier, page_classification,
//       contextual_tasks_inner_frame_url, &url, &write_url);
//
// Before running: update the two pre-existing AdjustTextForCopy call sites
// in that file with the new boolean argument (see README.md in this
// directory), rebase onto the Chromium revision under test, and verify
// every expectation against real FormatUrl() output. In particular, if
// CompleteCopyPreservesReservedEscapes or CompleteCopyLockEmoji fails
// because FormatUrl() decodes more than expected, stop and treat that as a
// security-review finding — do not silently change the expectation.

// Complete copy of an unmodified Bengali URL: plain text is the readable
// display form, while the GURL remains canonical.
TEST_F(OmniboxTextUtilTest, CompleteBengaliCopyIsReadable) {
  const GURL page_url(
      "https://bn.wikipedia.org/wiki/"
      "%E0%A6%AE%E0%A6%BE%E0%A6%89%E0%A6%A8%E0%A7%8D%E0%A6%9F_"
      "%E0%A6%B0%E0%A6%BE%E0%A6%B6%E0%A6%AE%E0%A7%8B%E0%A6%B0");
  location_bar_model()->set_url(page_url);

  std::u16string result = base::UTF8ToUTF16(page_url.spec());
  GURL url;
  bool write_url = false;
  omnibox::AdjustTextForCopy(
      0, /*is_complete_url_copy=*/true, &result,
      /*has_user_modified_text=*/false, /*is_keyword_selected=*/false,
      std::nullopt, client()->GetNavigationEntryURL(),
      client()->GetAutocompleteClassifier(),
      client()->GetPageClassification(/*is_prefetch=*/false),
      client()->GetContextualTasksInnerFrameURL(), &url, &write_url);

  EXPECT_EQ(base::UTF8ToUTF16(
                "https://bn.wikipedia.org/wiki/মাউন্ট_রাশমোর"),
            result);
  EXPECT_EQ(page_url, url);
  EXPECT_TRUE(write_url);
}

// The same from-the-start copy without a complete selection keeps today's
// canonical-spec behavior byte-for-byte (Unicode formatting is gated on
// completeness; pre-existing sel_min==0 substitution is unchanged).
TEST_F(OmniboxTextUtilTest, IncompleteCopyKeepsCanonicalSpec) {
  const GURL page_url(
      "https://bn.wikipedia.org/wiki/"
      "%E0%A6%AE%E0%A6%BE%E0%A6%89%E0%A6%A8%E0%A7%8D%E0%A6%9F_"
      "%E0%A6%B0%E0%A6%BE%E0%A6%B6%E0%A6%AE%E0%A7%8B%E0%A6%B0");
  location_bar_model()->set_url(page_url);

  std::u16string result = base::UTF8ToUTF16(page_url.spec());
  GURL url;
  bool write_url = false;
  omnibox::AdjustTextForCopy(
      0, /*is_complete_url_copy=*/false, &result,
      /*has_user_modified_text=*/false, /*is_keyword_selected=*/false,
      std::nullopt, client()->GetNavigationEntryURL(),
      client()->GetAutocompleteClassifier(),
      client()->GetPageClassification(/*is_prefetch=*/false),
      client()->GetContextualTasksInnerFrameURL(), &url, &write_url);

  EXPECT_EQ(base::UTF8ToUTF16(page_url.spec()), result);
  EXPECT_EQ(page_url, url);
  EXPECT_TRUE(write_url);
}

// A partial selection that does not start at the beginning is copied
// exactly, regardless of the completeness flag.
TEST_F(OmniboxTextUtilTest, PartialSelectionNotAtStartUntouched) {
  std::u16string result = base::UTF8ToUTF16(u"wiki/মাউন্ট");
  const std::u16string original = result;
  GURL url;
  bool write_url = false;
  omnibox::AdjustTextForCopy(
      5, /*is_complete_url_copy=*/false, &result,
      /*has_user_modified_text=*/false, /*is_keyword_selected=*/false,
      std::nullopt, client()->GetNavigationEntryURL(),
      client()->GetAutocompleteClassifier(),
      client()->GetPageClassification(/*is_prefetch=*/false),
      client()->GetContextualTasksInnerFrameURL(), &url, &write_url);

  EXPECT_EQ(original, result);
  EXPECT_FALSE(write_url);
}

// Reserved ASCII escapes must not be decoded into URL delimiters by the
// display formatter used for complete copies.
TEST_F(OmniboxTextUtilTest, CompleteCopyPreservesReservedEscapes) {
  const GURL page_url("https://example.test/a%2Fb?q=x%3Fy%23z%20w&p=%25");
  location_bar_model()->set_url(page_url);

  std::u16string result = base::UTF8ToUTF16(page_url.spec());
  GURL url;
  bool write_url = false;
  omnibox::AdjustTextForCopy(
      0, /*is_complete_url_copy=*/true, &result,
      /*has_user_modified_text=*/false, /*is_keyword_selected=*/false,
      std::nullopt, client()->GetNavigationEntryURL(),
      client()->GetAutocompleteClassifier(),
      client()->GetPageClassification(/*is_prefetch=*/false),
      client()->GetContextualTasksInnerFrameURL(), &url, &write_url);

  EXPECT_EQ(base::UTF8ToUTF16("https://example.test/a%2Fb?q=x%3Fy%23z%20w&p=%25"),
            result);
  EXPECT_EQ(page_url, url);
  EXPECT_TRUE(write_url);
}

// U+1F512 LOCK can mimic browser security UI. The reference policy keeps it
// encoded (see ../../SECURITY.md). If FormatUrl() decodes it, this test
// must fail loudly so the behavior gets explicit Chromium security review;
// do not "fix" the expectation without that review.
TEST_F(OmniboxTextUtilTest, CompleteCopyLockEmoji) {
  const GURL page_url("https://example.test/%F0%9F%94%92");
  location_bar_model()->set_url(page_url);

  std::u16string result = base::UTF8ToUTF16(page_url.spec());
  GURL url;
  bool write_url = false;
  omnibox::AdjustTextForCopy(
      0, /*is_complete_url_copy=*/true, &result,
      /*has_user_modified_text=*/false, /*is_keyword_selected=*/false,
      std::nullopt, client()->GetNavigationEntryURL(),
      client()->GetAutocompleteClassifier(),
      client()->GetPageClassification(/*is_prefetch=*/false),
      client()->GetContextualTasksInnerFrameURL(), &url, &write_url);

  EXPECT_EQ(base::UTF8ToUTF16("https://example.test/%F0%9F%94%92"), result);
  EXPECT_EQ(page_url, url);
  EXPECT_TRUE(write_url);
}

// Reader Mode: a complete copy still copies the original article URL, in
// readable form when the article URL contains non-ASCII path text.
TEST_F(OmniboxTextUtilTest, ReaderModeCompleteCopyIsReadable) {
  const GURL article_url(
      "https://example.test/article/"
      "%E0%A6%95%E0%A7%8D%E0%A6%B7%E0%A6%AE%E0%A6%A4%E0%A6%BE");
  const GURL distiller_url =
      web_distiller::url_utils::GetDistillerViewUrlFromUrl(
          web_distiller::kWebDistillerScheme, article_url, "title");
  location_bar_model()->set_url(distiller_url);

  std::u16string result = base::UTF8ToUTF16(distiller_url.spec());
  GURL url;
  bool write_url = false;
  omnibox::AdjustTextForCopy(
      0, /*is_complete_url_copy=*/true, &result,
      /*has_user_modified_text=*/false, /*is_keyword_selected=*/false,
      std::nullopt, client()->GetNavigationEntryURL(),
      client()->GetAutocompleteClassifier(),
      client()->GetPageClassification(/*is_prefetch=*/false),
      client()->GetContextualTasksInnerFrameURL(), &url, &write_url);

  EXPECT_EQ(base::UTF8ToUTF16("https://example.test/article/ক্ষমতা"), result);
  EXPECT_EQ(article_url, url);
  EXPECT_TRUE(write_url);
}
