# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2027_01_01_000000) do
  create_table "books", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.string "title", null: false
    t.string "authors"
    t.string "publisher"
    t.string "published_on", limit: 20
    t.string "isbn13", limit: 13
    t.integer "page_count"
    t.string "cover_url", limit: 1000
    t.string "status", limit: 20, default: "tsundoku", null: false
    t.boolean "disposed", default: false, null: false
    t.integer "purchase_price"
    t.date "purchased_on"
    t.integer "current_page"
    t.integer "rating"
    t.text "review"
    t.date "started_on"
    t.date "finished_on"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["isbn13"], name: "index_books_on_isbn13", unique: true
  end
end
