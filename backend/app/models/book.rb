class Book < ApplicationRecord
  enum :status, { tsundoku: "tsundoku", reading: "reading", finished: "finished" }, validate: true

  # 空欄は NULL にする(ISBN は一意のため、空文字を保存すると2冊目が登録できない)
  normalizes :title, :authors, :publisher, :published_on, with: ->(value) { value.strip.presence }
  normalizes :isbn13, with: ->(value) { value.unicode_normalize(:nfkc).delete("- ").presence }

  validates :title, presence: true, length: { maximum: 255 }
  validates :authors, :publisher, length: { maximum: 255 }
  validates :published_on, length: { maximum: 20 }
  validates :page_count, allow_blank: true,
    numericality: { only_integer: true, greater_than: 0, less_than_or_equal_to: 100_000 }
  validates :purchase_price, allow_blank: true,
    numericality: { only_integer: true, greater_than_or_equal_to: 0, less_than_or_equal_to: 10_000_000 }
  validates :isbn13, uniqueness: true, allow_nil: true
  validate :isbn13_must_be_valid
  validate :purchased_on_must_be_date

  private
    # 13桁で 978/979 から始まり、最後の1桁(チェック用の数字)が合うことを確認する
    def isbn13_must_be_valid
      return if isbn13.nil?

      valid = isbn13.match?(/\A97[89][0-9]{10}\z/) &&
        isbn13.each_char.with_index.sum { |digit, i| digit.to_i * (i.even? ? 1 : 3) } % 10 == 0
      errors.add(:isbn13, :invalid) unless valid
    end

    # 存在しない日付は nil に変換されるので、入力があったかどうかで判定する
    def purchased_on_must_be_date
      errors.add(:purchased_on, :invalid) if purchased_on.nil? && purchased_on_before_type_cast.present?
    end
end
