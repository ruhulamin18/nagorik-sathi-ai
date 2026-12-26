'use client';

import React from 'react';
import { PageHeader } from '@/components/nagorik/design-system';

export default function AboutHelpView() {
  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={['নাগরিক পোর্টাল', 'সহায়তা, প্রশ্নোত্তর ও যোগাযোগ']}
        titleBn="প্ল্যাটফর্ম পরিচিতি, সচরাচর জিজ্ঞাসিত প্রশ্নোত্তর (FAQ) ও যোগাযোগ"
        descriptionBn="নাগরিক সাথী এআই প্ল্যাটফর্মের উদ্দেশ্য, অভিযোগ নিষ্পত্তির নিয়মাবলি এবং দপ্তরসমূহের যোগাযোগের ঠিকানা।"
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-civic-border-soft rounded-lg p-6 space-y-3">
          <h2 className="text-base font-bold text-civic-primary">
            আমাদের সম্পর্কে (About Nagorik Sathi AI)
          </h2>
          <p className="text-xs text-civic-text leading-relaxed">
            নাগরিক সাথী এআই একটি প্রাতিষ্ঠানিক ডিজিটাল নাগরিক সেবা ও বহু-বিভাগীয় অভিযোগ সমন্বয় প্ল্যাটফর্ম। এর মূল লক্ষ্য হলো নাগরিকের বাংলা ভাষায় প্রদত্ত অভিযোগ (লিখিত বা ভয়েস) সঠিকভাবে বিশ্লেষণ করে সংশ্লিষ্ট দপ্তরে প্রেরণ করা এবং আন্তঃবিভাগীয় কাজের নির্ভরশীলতা (যেমন বর্জ্য অপসারণ → ড্রেনেজ পরিষ্কার → সড়ক মেরামত) স্বচ্ছভাবে সম্পন্ন করা।
          </p>
          <div className="p-4 rounded bg-civic-surface border border-civic-border-soft text-xs space-y-1.5">
            <div className="font-bold text-civic-primary">
              যোগাযোগের ঠিকানা (Contact Information):
            </div>
            <div>নগর ভবন (জোন-২ আঞ্চলিক কার্যালয়), মিরপুর, ঢাকা।</div>
            <div>হেল্পডেস্ক হটলাইন: ১৬১০৬ • জাতীয় সেবা: ৩৩৩</div>
            <div>ইমেইল: support@nagoriksathi.gov.bd</div>
          </div>
        </div>

        <div className="bg-white border border-civic-border-soft rounded-lg p-6 space-y-3">
          <h2 className="text-base font-bold text-civic-primary">
            সচরাচর জিজ্ঞাসিত প্রশ্নোত্তর (Help & FAQ)
          </h2>
          <div className="space-y-3 text-xs">
            <div className="p-3 rounded border border-civic-border-soft">
              <div className="font-bold text-civic-text">
                ১. কীভাবে নতুন অভিযোগ জমা দেব?
              </div>
              <p className="text-civic-muted mt-1">
                উপরের ‘নতুন অভিযোগ’ বাটনে ক্লিক করে আপনার ওয়ার্ড, স্থান ও সমস্যার বিবরণ বাংলায় লিখুন অথবা মাইক্রোফোন বাটনে চাপ দিয়ে মুখে বলুন।
              </p>
            </div>
            <div className="p-3 rounded border border-civic-border-soft">
              <div className="font-bold text-civic-text">
                ২. একের অধিক দপ্তর জড়িত থাকলে কীভাবে কাজ হয়?
              </div>
              <p className="text-civic-muted mt-1">
                সিস্টেম স্বয়ংক্রিয়ভাবে ক্রমানুসারে উপ-কাজ (Sub-tasks) তৈরি করে। প্রথম দপ্তর কাজ শেষ করে ছবি আপলোড করলে দ্বিতীয় দপ্তরের কাজ স্বয়ংক্রিয়ভাবে আনলক হয়।
              </p>
            </div>
            <div className="p-3 rounded border border-civic-border-soft">
              <div className="font-bold text-civic-text">
                ৩. কাজ সন্তোষজনক না হলে কী করব?
              </div>
              <p className="text-civic-muted mt-1">
                ‘অভিযোগ ট্র্যাকিং’ পাতায় গিয়ে আপনার ফাইলটি খুলুন এবং ‘পুনরায় খোলা (Reopen)’ বাটনে ক্লিক করে কারণ উল্লেখ করুন।
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
