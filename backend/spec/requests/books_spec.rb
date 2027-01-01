require "rails_helper"

RSpec.describe "Api::Books", type: :request do
  def create_book(attributes)
    post "/api/books", params: { book: attributes }, as: :json
  end

  describe "GET /api/books" do
    it "本がなければ空の一覧を返す" do
      get "/api/books"

      expect(response).to have_http_status(:ok)
      expect(response.parsed_body).to eq([])
    end

    it "登録が新しい順に返し、状態で絞り込める" do
      Book.create!(title: "古い積読", created_at: 2.days.ago)
      Book.create!(title: "読書中の本", status: "reading", created_at: 1.day.ago)
      Book.create!(title: "新しい積読")

      get "/api/books"
      expect(response.parsed_body.pluck("title")).to eq([ "新しい積読", "読書中の本", "古い積読" ])

      get "/api/books", params: { status: "tsundoku" }
      expect(response.parsed_body.pluck("title")).to eq([ "新しい積読", "古い積読" ])
    end
  end

  describe "POST /api/books" do
    it "タイトルだけで登録でき、状態は積読になる" do
      expect { create_book(title: "海辺の観測所") }.to change(Book, :count).by(1)

      expect(response).to have_http_status(:created)
      expect(response.parsed_body).to include("title" => "海辺の観測所", "status" => "tsundoku", "isbn13" => nil)
    end

    it "すべての項目を保存できる" do
      attributes = {
        title: "台所の哲学", authors: "森下 環", publisher: "三角出版", published_on: "2026-04",
        isbn13: "978-4-00-000000-0", page_count: "300", status: "reading",
        purchase_price: "1650", purchased_on: "2026-12-20"
      }

      create_book(attributes)

      expect(response).to have_http_status(:created)
      expect(response.parsed_body).to include(
        "isbn13" => "9784000000000", "page_count" => 300, "status" => "reading",
        "purchase_price" => 1650, "purchased_on" => "2026-12-20"
      )
    end

    it "空欄の ISBN は何冊でも登録できる" do
      create_book(title: "1冊目", isbn13: "")
      create_book(title: "2冊目", isbn13: "")

      expect(Book.count).to eq(2)
    end

    it "タイトルが空だと日本語のエラーを返す" do
      expect { create_book(title: " ") }.not_to change(Book, :count)

      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body["errors"]).to eq("title" => [ "を入力してください" ])
    end

    {
      "ページ数が0" => { page_count: 0 },
      "ページ数が小数" => { page_count: "1.5" },
      "金額がマイナス" => { purchase_price: -1 },
      "金額が数字でない" => { purchase_price: "千円" },
      "金額が大きすぎる" => { purchase_price: 3_000_000_000 },
      "ない日付" => { purchased_on: "2026-02-31" },
      "ISBN の桁が足りない" => { isbn13: "97840000" },
      "ISBN のチェック用の数字が違う" => { isbn13: "9784000000007" },
      "知らない状態" => { status: "lost" },
      "タイトルが256文字" => { title: "あ" * 256 }
    }.each do |name, invalid|
      it "#{name}と登録できない" do
        expect { create_book({ title: "本" }.merge(invalid)) }.not_to change(Book, :count)

        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body["errors"].keys).to eq([ invalid.keys.first.to_s ])
      end
    end

    it "同じ ISBN は登録できず、登録済みの本を返す" do
      book = Book.create!(title: "登録済みの本", isbn13: "9784000000000")

      expect { create_book(title: "もう一度", isbn13: "978-4000000000") }.not_to change(Book, :count)

      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body["existing_book"]).to eq("id" => book.id, "title" => "登録済みの本")
    end
  end
end
